import React from "react";
import type { SVGProps } from "react";

export function JamMenu(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -7 24 24" {...props}>
      <path
        fill="currentColor"
        d="M1 0h5a1 1 0 1 1 0 2H1a1 1 0 1 1 0-2m7 8h5a1 1 0 0 1 0 2H8a1 1 0 1 1 0-2M1 4h12a1 1 0 0 1 0 2H1a1 1 0 1 1 0-2"
      ></path>
    </svg>
  );
}
export function MindzedSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 46 35"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      {...props}
    >
      <rect
        y={35}
        width={35}
        height={46}
        transform="rotate(-90 0 35)"
        fill="url(#pattern0_3019_292)"
      />
      <defs>
        <pattern
          id="pattern0_3019_292"
          patternContentUnits="objectBoundingBox"
          width={1}
          height={1}
        >
          <use
            xlinkHref="#image0_3019_292"
            transform="matrix(0.00327663 0 0 0.00239503 -0.0144311 -0.0313901)"
          />
        </pattern>
        <image
          id="image0_3019_292"
          width={314}
          height={440}
          preserveAspectRatio="none"
          xlinkHref="data:image/png;base64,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"
        />
      </defs>
    </svg>
  );
}

export function MaterialSymbolsDashboard2Rounded(
  props: SVGProps<SVGSVGElement>
) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}>
      <path
        fill="currentColor"
        d="M16 20q-.425 0-.712-.288T15 19v-5q0-.425.288-.712T16 13h5q.425 0 .713.288T22 14v5q0 .425-.288.713T21 20zm-4-9q-.425 0-.712-.288T11 10V5q0-.425.288-.712T12 4h9q.425 0 .713.288T22 5v5q0 .425-.288.713T21 11zm-9 9q-.425 0-.712-.288T2 19v-5q0-.425.288-.712T3 13h9q.425 0 .713.288T13 14v5q0 .425-.288.713T12 20zm0-9q-.425 0-.712-.288T2 10V5q0-.425.288-.712T3 4h5q.425 0 .713.288T9 5v5q0 .425-.288.713T8 11z"
      ></path>
    </svg>
  );
}

export function MaterialSymbolsPersonOutline(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M12 11q-1.45 0-2.475-1.025T8.5 7.5t1.025-2.475T12 4t2.475 1.025T15.5 7.5t-1.025 2.475T12 11m0 9q-2.7 0-5.025-1.162T3.35 15.65q-.175-.25-.063-.513t.388-.412q1.55-1.025 3.325-1.575T12 12.6t5.013.55t3.312 1.575q.275.15.388.413t-.063.512q-1.3 2.15-3.625 3.313T12 20m0-2q1.9 0 3.513-.812t2.587-2.188q-1.275-.825-2.825-1.263T12 13.3t-3.275.438t-2.825 1.262q.975 1.375 2.588 2.188T12 18m0-9q.625 0 1.063-.437T13.5 7.5t-.437-1.062T12 6t-1.062.438T10.5 7.5t.438 1.063T12 9m0 9m0-1.5"/>
    </svg>
  )
}

export function RiUser3Fill(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="currentColor" 
      height="1em" 
      width="1em" 
      {...props}
    >
      <path d="M20 22h-2v-2a3 3 0 0 0-3-3H9a3 3 0 0 0-3 3v2H4v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2zm-8-9a6 6 0 1 1 0-12 6 6 0 0 1 0 12zm0-2a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
    </svg>
  );
}

export function MaterialSymbolsArrowBackRounded(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="m7.825 13l4.9 4.9q.275.275.275.7t-.275.7q-.275.275-.7.275t-.7-.275l-6.6-6.6q-.15-.15-.213-.325T4.45 12q0-.2.063-.375t.212-.325l6.6-6.6q.275-.275.7-.275t.7.275q.275.275.275.7t-.275.7L7.825 11H19q.425 0 .713.288T20 12q0 .425-.288.713T19 13z"></path>
    </svg>
  );
}

// --- LARGE ACCOUNT CIRCLE SYMBOL ---
export function MaterialSymbolsAccountCircle(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10-4.48 10-10S17.52 2 12 2m0 4c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6m0 14c-2.03 0-4.43-.82-6.14-2.88a9.947 9.947 0 0 1 12.28 0C16.43 19.18 14.03 20 12 20"/>
    </svg>
  );
}

export function MaterialSymbolsSearchRounded(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M9.5 16q-2.725 0-4.612-1.887T3 9.5t1.888-4.612T9.5 3t4.613 1.888T16 9.5q0 1.1-.35 2.075T14.7 13.3l5.6 5.6q.275.275.275.7t-.275.7t-.7.275t-.7-.275l-5.6-5.6q-.75.6-1.725.95T9.5 16m0-2q1.875 0 3.188-1.312T14 9.5t-1.312-3.187T9.5 5T6.313 6.313T5 9.5t1.313 3.188T9.5 14"/>
    </svg>
  );
}

// --- EXIT / LOGOUT SYMBOL ---
export function MaterialSymbolsExitToAppRounded(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M5 21q-.825 0-1.412-.587T3 19V5q0-.825.588-1.412T5 3h7v2H5v14h7v2zm11-4l-1.4-1.4l2.6-2.6H9v-2h8.2l-2.6-2.6L16 7l5 5z"/>
    </svg>
  );
}

// --- LOGOUT ICON (FOR TERMINATING SESSION) ---
export function MaterialSymbolsLogoutRounded(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M5 21q-.825 0-1.412-.587T3 19V5q0-.825.588-1.412T5 3h7v2H5v14h7v2zm11-4l-1.4-1.4l2.6-2.6H9v-2h8.2l-2.6-2.6L16 7l5 5z"/>
    </svg>
  );
}

// --- SETTINGS/CUSTOMIZE ICON ---
export function MaterialSymbolsDashboardCustomizeOutline(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M3 11V3h8v8zm2-6v2h4V5zm8 6V3h8v8zm2-6v2h4V5zM3 21v-8h8v8zm2-6v2h4v-2zm10 6v-3h-3v-2h3v-3h2v3h3v2h-3v3z"/>
    </svg>
  );
}

export function Fa7SolidHandBackFist(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" {...props}>
      <path
        fill="currentColor"
        d="M7.4 253.6C2.6 245.9 0 237.1 0 228v-36c0-26.5 21.5-48 48-48h16V64c0-26.5 21.5-48 48-48c17.3 0 32.4 9.1 40.9 22.8C157.2 16.7 176.7 0 200 0c23.4 0 42.9 16.8 47.1 38.9c7.3-4.4 15.8-6.9 24.9-6.9c22.1 0 40.8 15 46.3 35.4c5.5-2.2 11.4-3.4 17.7-3.4c26.5 0 48 21.5 48 48v96.9c0 9.9-2.3 19.7-6.8 28.6l-39.6 79.1c-10.8 21.7-33 35.4-57.2 35.4H96c-16.5 0-31.8-8.4-40.6-22.4zM32 480v-48c0-17.7 14.3-32 32-32h256c17.7 0 32 14.3 32 32v48c0 17.7-14.3 32-32 32H64c-17.7 0-32-14.3-32-32"
      ></path>
    </svg>
  );
}

export function RiBuilding2Fill(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}>
      <path
        fill="currentColor"
        d="M12 19h2V6l6.394 2.74a1 1 0 0 1 .606.92V19h2v2H1v-2h2V5.65a1 1 0 0 1 .594-.914l7.703-3.423a.5.5 0 0 1 .703.456z"
      ></path>
    </svg>
  );
}

export function UimSignout(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}>
      <path
        fill="currentColor"
        d="m21.207 11.293l-3-3a1 1 0 1 0-1.414 1.415L18.086 11H12.5a1 1 0 0 0 0 2h5.586l-1.293 1.293a1 1 0 1 0 1.414 1.414l3-3a1 1 0 0 0 0-1.415Z"
      ></path>
      <path
        fill="currentColor"
        d="M12.5 13a1 1 0 0 1 0-2h4V5a3.003 3.003 0 0 0-3-3h-8a3.003 3.003 0 0 0-3 3v14a3.003 3.003 0 0 0 3 3h8a3.003 3.003 0 0 0 3-3v-6Z"
        opacity={0.5}
      ></path>
    </svg>
  );
}

export function Up(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" {...props}>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={4}
        d="m13 30l12-12l12 12"
      ></path>
    </svg>
  );
}

export function Down(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" {...props}>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={4}
        d="M36 18L24 30L12 18"
      ></path>
    </svg>
  );
}

export function FluentPerson16Filled(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" {...props}>
      <path
        fill="currentColor"
        d="M11.5 8A1.5 1.5 0 0 1 13 9.5v.5c0 1.971-1.86 4-5 4s-5-2.029-5-4v-.5A1.5 1.5 0 0 1 4.5 8zM8 1.5A2.75 2.75 0 1 1 8 7a2.75 2.75 0 0 1 0-5.5"
      ></path>
    </svg>
  );
}

// export function AkarIconsEdit(props: SVGProps<SVGSVGElement>) {
//   return (
//     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}>
//       <path
//         fill="currentColor"
//         d="M20.71 7.04a1.003 1.003 0 0 0 0-1.42l-2.34-2.34a1.003 1.003 0 0 0-1.42 0L3 17.25V21h3.75L20.71 7.04zM5.92 19H5v-.92l10.06-10.06.92.92L5.92 19z"
//       />
//     </svg>
//   );
// }

export function AkarIconsEdit(props: SVGProps<SVGSVGElement>) {
	return (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}><g className="edit-outline"><g fill="currentColor" fillRule="evenodd" className="Vector" clipRule="evenodd"><path d="M2 6.857A4.857 4.857 0 0 1 6.857 2H12a1 1 0 1 1 0 2H6.857A2.857 2.857 0 0 0 4 6.857v10.286A2.857 2.857 0 0 0 6.857 20h10.286A2.857 2.857 0 0 0 20 17.143V12a1 1 0 1 1 2 0v5.143A4.857 4.857 0 0 1 17.143 22H6.857A4.857 4.857 0 0 1 2 17.143z"></path><path d="m15.137 13.219l-2.205 1.33l-1.033-1.713l2.205-1.33l.003-.002a1.2 1.2 0 0 0 .232-.182l5.01-5.036a3 3 0 0 0 .145-.157c.331-.386.821-1.15.228-1.746c-.501-.504-1.219-.028-1.684.381a6 6 0 0 0-.36.345l-.034.034l-4.94 4.965a1.2 1.2 0 0 0-.27.41l-.824 2.073a.2.2 0 0 0 .29.245l1.032 1.713c-1.805 1.088-3.96-.74-3.18-2.698l.825-2.072a3.2 3.2 0 0 1 .71-1.081l4.939-4.966l.029-.029c.147-.15.641-.656 1.24-1.02c.327-.197.849-.458 1.494-.508c.74-.059 1.53.174 2.15.797a2.9 2.9 0 0 1 .845 1.75a3.15 3.15 0 0 1-.23 1.517c-.29.717-.774 1.244-.987 1.457l-5.01 5.036q-.28.281-.62.487m4.453-7.126s-.004.003-.013.006z"></path></g></g></svg>);
}

export function BasilAdd(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}>
      <path
        fill="currentColor"
        d="M12 5a1 1 0 0 1 1 1v5h5a1 1 0 1 1 0 2h-5v5a1 1 0 1 1-2 0v-5H6a1 1 0 1 1 0-2h5V6a1 1 0 0 1 1-1z"
      />
    </svg>
  );
}

export const BasilRefreshOutline = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
    <path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.722 9.444a7 7 0 1 0-1.428 6.556m1.428-6.556v-4.667m0 4.667h-4.667" />
  </svg>
);


export function MdiDeleteOutline(props: SVGProps<SVGSVGElement>) {
	return (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" {...props}><path fill="currentColor" d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM8 9h8v10H8zm7.5-5l-1-1h-5l-1 1H5v2h14V4z"></path></svg>);
}

// --- CALENDAR SYMBOL (MINIMALIST) ---
export function MindzedCalendarIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" {...props}>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
      <line x1="16" y1="2" x2="16" y2="6"></line>
      <line x1="8" y1="2" x2="8" y2="6"></line>
      <line x1="3" y1="10" x2="21" y2="10"></line>
    </svg>
  );
}

// --- PASSWORD VIEW (EYE OPEN) ---
export function MindzedEyeOpen(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" {...props}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}

// --- PASSWORD HIDE (EYE CLOSED/BLINKING) ---
export function MindzedEyeClosed(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" {...props}>
      <path d="M1 12s4 8 11 8 11-8 11-8" />
      <line x1="12" y1="20" x2="12" y2="17" />
      <line x1="5" y1="17.5" x2="7" y2="15" />
      <line x1="19" y1="17.5" x2="17" y2="15" />
    </svg>
  );
}

export const RiShieldKeyholeLine = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
    <path d="M12 1l8.227 4.836A1 1 0 0121 6.72V12a9 9 0 01-18 0V6.72a1 1 0 01.773-.984L12 1zm0 2.145L5 6.257V12a7 7 0 1014 0V6.257L12 3.145zM12 17a2 2 0 110-4 2 2 0 010 4z" />
  </svg>
);

export const RiInformationLine = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
    <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-2a8 8 0 100-16 8 8 0 000 16zM11 7h2v2h-2V7zm0 4h2v6h-2v-6z" />
  </svg>
);

export const RiCheckboxCircleFill = ({ width = 24, height = 24, ...props }: React.SVGProps<SVGSVGElement>) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    width={width} 
    height={height} 
    {...props}
  >
    <path d="M12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2ZM17.2929 9.70711L11 16L6.70711 11.7071L8.12132 10.2929L11 13.1716L15.8787 8.29289L17.2929 9.70711Z"></path>
  </svg>
);

export const RiCloseLine = ({ width = 24, height = 24, ...props }: React.SVGProps<SVGSVGElement>) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    width={width} 
    height={height} 
    {...props}
  >
    <path d="M12.0007 10.5865L16.9504 5.63672L18.3646 7.05093L13.4149 12.0007L18.3646 16.9504L16.9504 18.3646L12.0007 13.4149L7.05093 18.3646L5.63672 16.9504L10.5865 12.0007L5.63672 7.05093L7.05093 5.63672L12.0007 10.5865Z"></path>
  </svg>
);

export function RiGroupLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M2 22a8 8 0 1 1 16 0H2zm8-9c-3.315 0-6-2.685-6-6s2.685-6 6-6 6 2.685 6 6-2.685 6-6 6zm10 4c0-1.765-.544-3.407-1.472-4.764A5.992 5.992 0 0 1 22 17v5h-4v-5c0-.987-.197-1.928-.553-2.784A7.95 7.95 0 0 1 20 17zm-4.5-9a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z" />
    </svg>
  );
}

export function RiBuilding4Line(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M21 19h2v2H1v-2h2V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15h4v-8h-2V9h3a1 1 0 0 1 1 1v9zM5 5v14h8V5H5zm2 2h4v2H7V7zm0 4h4v2H7v-2zm0 4h4v2H7v-2z" />
    </svg>
  );
}

export function RiFolderProjectsLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M3 3h8l2 2h8a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm0 4v12h18V7H3zm9 3h6v2h-6v-2zm-6 4h12v2H6v-2z" />
    </svg>
  );
}

export function RiFileList3Line(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M19 22H5a3 3 0 0 1-3-3V3a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v12h4v4a3 3 0 0 1-3 3zm-1-5v2a1 1 0 0 0 2 0v-2h-2zm-2 3V4H4v15a1 1 0 0 0 1 1h11zm-8-9h6v2H8v-2zm0-4h6v2H8V7zm0 8h4v2H8v-2z" />
    </svg>
  );
}

export function RiShieldCheckLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M12 1l8.227 4.836A1 1 0 0 1 21 6.72V12a9 9 0 0 1-18 0V6.72a1 1 0 0 1 .773-.984L12 1zm0 2.145L5 6.257V12a7 7 0 1 0 14 0V6.257L12 3.145zm3.707 6.148l1.414 1.414-5.657 5.657-3.535-3.536 1.414-1.414 2.121 2.122 4.243-4.243z" />
    </svg>
  );
}

export function RiRouteLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M4 15V8.5a4.5 4.5 0 0 1 9 0v7a2.5 2.5 0 1 0 5 0V8.83a3.001 3.001 0 1 1 2 0V15.5a4.5 4.5 0 1 1-9 0V8.5a2.5 2.5 0 0 0-5 0V15.17a3.001 3.001 0 1 1-2 0zM19 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM5 18a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
    </svg>
  );
}

export function RiWhatsappFill(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M19.05 4.91A9.816 9.816 0 0 0 12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01zm-7.01 15.24c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c.02 4.54-3.68 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.55.12.17 1.74 2.66 4.21 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.17-.47-.29z" />
    </svg>
  );
}

export function RiSparklingFill(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" height="1em" width="1em" {...props}>
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2zm7.5 12.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6zm-15 0l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6z" />
    </svg>
  );
}

export function RiUserSearchLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}><path fill="currentColor" d="M12 14v2a6 6 0 0 0-6 6H4a8 8 0 0 1 8-8m0-1c-3.315 0-6-2.685-6-6s2.685-6 6-6s6 2.685 6 6s-2.685 6-6 6m0-2c2.21 0 4-1.79 4-4s-1.79-4-4-4s-4 1.79-4 4s1.79 4 4 4m9.446 9.032l1.504 1.504l-1.414 1.414l-1.504-1.504a4 4 0 1 1 1.414-1.414M18 20a2 2 0 1 0 0-4a2 2 0 0 0 0 4"></path></svg>
  )
}

export function RiMailSendLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}><path fill="currentColor" d="M21 3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm-1 2H4v14h16zm-7.696 6.786l-2.072 2.071l-5.69-5.69l1.415-1.414l4.275 4.275l7.071-7.071l1.414 1.414zm-9.011 2.335h5v2h-5zm0 3.5h7v2h-7z"></path></svg>
  )
}

export function RiRadarLine(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" {...props}>
      <path fill="currentColor" d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2m0 2a8 8 0 0 0-8 8a7.96 7.96 0 0 0 2.215 5.576l1.424-1.424A5.96 5.96 0 0 1 6 12a6 6 0 0 1 6-6a5.96 5.96 0 0 1 4.152 1.639l1.424-1.424A7.96 7.96 0 0 0 12 4m0 4a4 4 0 0 0-4 4c0 .825.25 1.591.68 2.227l1.458-1.458A1.99 1.99 0 0 1 10 12a2 2 0 1 1 2 2c-.28 0-.54-.058-.769-.138l-1.458 1.458A3.99 3.99 0 0 0 12 16a4 4 0 0 0 0-8"></path>
    </svg>
  );
}

