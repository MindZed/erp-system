// src/lib/recon/markdown-parser.ts

import { ParsedSurveyTemplate, QuestionType, SurveyOption, SurveyQuestion, SurveySection } from "./types";

/**
 * Intelligent pain score assigner based on semantic text analysis
 */
function inferPainScore(optionText: string): number {
  const lower = optionText.toLowerCase();

  // Severe operational pain (8-10)
  if (
    lower.includes("handwritten") ||
    lower.includes("paper") ||
    lower.includes("manual") ||
    lower.includes("thermal") ||
    lower.includes("lose") ||
    lower.includes("losing") ||
    lower.includes("dispute") ||
    lower.includes("not capturing") ||
    lower.includes("no active") ||
    lower.includes("no advance") ||
    lower.includes("frequent") ||
    lower.includes("15+ groups") ||
    lower.includes("turn away") ||
    lower.includes("unmanaged") ||
    lower.includes("tedious") ||
    lower.includes("30–60 mins") ||
    lower.includes("30-60 mins") ||
    lower.includes("mismatch") ||
    lower.includes("theft") ||
    lower.includes("trust-based")
  ) {
    return 9;
  }

  // Moderate pain / friction (4-7)
  if (
    lower.includes("walk") ||
    lower.includes("verbal") ||
    lower.includes("separate") ||
    lower.includes("pendrive") ||
    lower.includes("usb") ||
    lower.includes("hdmi") ||
    lower.includes("laptop") ||
    lower.includes("occasionally") ||
    lower.includes("rarely") ||
    lower.includes("5–15 groups") ||
    lower.includes("5-15 groups") ||
    lower.includes("end of day") ||
    lower.includes("end-of-day") ||
    lower.includes("offline") ||
    lower.includes("screenshot")
  ) {
    return 6;
  }

  // Digitized / low pain (0-2)
  if (
    lower.includes("instant") ||
    lower.includes("automated") ||
    lower.includes("1-click") ||
    lower.includes("one-click") ||
    lower.includes("cloud") ||
    lower.includes("whatsapp") ||
    lower.includes("integrated") ||
    lower.includes("unified") ||
    lower.includes("never") ||
    lower.includes("less than 15") ||
    lower.includes("< 15") ||
    lower.includes("dedicated") ||
    lower.includes("real-time") ||
    lower.includes("under 5 groups") ||
    lower.includes("< 5 groups")
  ) {
    return 1;
  }

  return 4; // Default baseline
}

/**
 * Parses any AI-generated or custom Markdown survey into a structured template
 */
export function parseSurveyMarkdown(markdown: string): ParsedSurveyTemplate {
  const lines = markdown.split(/\r?\n/);
  
  let title = "Field Operational Audit";
  let subtitle = "Field Benchmarking Survey";
  let clusterBadge = "Ground Survey";
  
  const sections: SurveySection[] = [];
  let currentSection: SurveySection | null = null;
  let currentQuestion: SurveyQuestion | null = null;

  let sectionCounter = 0;
  let questionCounter = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) continue;

    // 1. Detect H1 Document Titles
    if (line.startsWith("# ") && !currentSection) {
      const heading = line.replace(/^#\s+/, "").trim();
      if (heading.toLowerCase().includes("initiative") || heading.toLowerCase().includes("technologies")) {
        subtitle = heading;
      } else {
        title = heading;
      }
      continue;
    }

    // 2. Detect Cluster / Metadata lines (e.g. **Field Benchmarking Study • Park Street...**)
    if (line.includes("Cluster") || line.includes("Study") || line.includes("Field")) {
      const match = line.match(/\*\*(.*?)\*\*/);
      if (match && match[1]) {
        clusterBadge = match[1];
      }
    }

    // 3. Detect Section Headers (## SEC 1 — ...) or (## INTERNAL PITCH ...)
    if (line.startsWith("## ")) {
      // Save prior question if pending
      if (currentQuestion && currentSection) {
        currentSection.questions.push(currentQuestion);
        currentQuestion = null;
      }

      // Save prior section if pending
      if (currentSection) {
        sections.push(currentSection);
      }

      sectionCounter++;
      const sectionHeading = line.replace(/^##\s+/, "").trim();
      const isInternal = sectionHeading.toLowerCase().includes("internal") || sectionHeading.toLowerCase().includes("pitch");

      const parts = sectionHeading.split(/—|-|:/);
      let secTitle = sectionHeading;
      let secSubtitle = `SEC ${sectionCounter}`;

      if (parts.length > 1) {
        secSubtitle = parts[0].trim();
        secTitle = parts.slice(1).join(" - ").trim();
      }

      currentSection = {
        id: `sec-${sectionCounter}`,
        order: sectionCounter,
        title: secTitle,
        subtitle: secSubtitle,
        icon: isInternal ? "🎯" : sectionCounter === 1 ? "⚡" : sectionCounter === 2 ? "📈" : sectionCounter === 3 ? "👥" : "📋",
        questions: []
      };
      continue;
    }

    // Ensure we have a default section if questions start before ##
    if (!currentSection) {
      sectionCounter++;
      currentSection = {
        id: `sec-${sectionCounter}`,
        order: sectionCounter,
        title: "General Information",
        subtitle: "SEC 1",
        questions: []
      };
    }

    // 4. Detect Questions (### 1. Question? or ### Question?)
    if (line.startsWith("### ")) {
      if (currentQuestion) {
        currentSection.questions.push(currentQuestion);
        currentQuestion = null;
      }

      questionCounter++;
      const qText = line.replace(/^###\s+/, "").replace(/^\d+\.\s*/, "").trim();
      const isInternal = currentSection.title.toLowerCase().includes("internal");

      currentQuestion = {
        id: `q-${questionCounter}`,
        order: questionCounter,
        label: qText,
        type: "SINGLE_CHOICE",
        options: [],
        isRequired: !isInternal,
        isInternal,
        isExpress: questionCounter <= 6 || qText.toLowerCase().includes("waitlist") || qText.toLowerCase().includes("pos")
      };
      continue;
    }

    // 5. Detect Percentage Split lines (e.g. Swiggy / Zomato: ______ % and Direct: ______ %)
    if (line.includes("______ %") || line.includes("_____%") || (line.includes(":") && line.includes("______"))) {
      if (currentQuestion) {
        currentQuestion.type = "PERCENTAGE_SPLIT";
        
        // Extract split label
        const colonIdx = line.indexOf(":");
        if (colonIdx !== -1) {
          const splitName = line.substring(0, colonIdx).replace(/\*\*/g, "").trim();
          if (!currentQuestion.splitLabels) {
            currentQuestion.splitLabels = [splitName, "Direct / Phone Calls"];
          } else {
            currentQuestion.splitLabels[1] = splitName;
          }
        }
      }
      continue;
    }

    // 6. Detect Blank Lines (e.g. _________________________ or - ____________________)
    if (line.startsWith("_____") || line.includes("________________") || /^[-*]?\s*_{3,}/.test(line)) {
      if (currentQuestion) {
        currentQuestion.type = "TEXTAREA";
        currentQuestion.placeholder = "Enter manager's feedback / response...";
      }
      continue;
    }

    // 7. Detect Options (- [ ] Option or - [x] Option or * [ ] Option or [ ] Option)
    const optMatch = line.match(/^[-*]?\s*\[[ xX]?\]\s*(.*)/);
    if (optMatch && optMatch[1]) {
      const optText = optMatch[1].trim();

      if (currentQuestion) {
        const optionId = `opt-${currentQuestion.id}-${currentQuestion.options.length + 1}`;
        currentQuestion.options.push({
          id: optionId,
          label: optText,
          painScore: inferPainScore(optText)
        });
      }
      continue;
    }

    // Detect inline options in format: `[ ] Under 5` `[ ] 5-15` `[ ] 15+`
    if (line.includes("[ ]") || line.includes("[x]")) {
      const inlineMatches = line.match(/`?\[\s*\]\s*([^`\]]+)`?/g);
      if (inlineMatches && currentQuestion) {
        for (const match of inlineMatches) {
          const cleaned = match.replace(/`?\[\s*\]\s*/, "").replace(/`$/, "").trim();
          if (cleaned) {
            currentQuestion.options.push({
              id: `opt-${currentQuestion.id}-${currentQuestion.options.length + 1}`,
              label: cleaned,
              painScore: inferPainScore(cleaned)
            });
          }
        }
      }
    }
  }

  // Push lingering question & section
  if (currentQuestion && currentSection) {
    currentSection.questions.push(currentQuestion);
  }
  if (currentSection && !sections.includes(currentSection)) {
    sections.push(currentSection);
  }

  // Final pass: ensure questions with no options default to TEXTAREA
  for (const sec of sections) {
    for (const q of sec.questions) {
      if (q.options.length === 0 && q.type === "SINGLE_CHOICE") {
        q.type = "TEXTAREA";
        q.placeholder = "Enter response...";
      }
    }
  }

  return {
    title,
    subtitle,
    clusterBadge,
    sections
  };
}
