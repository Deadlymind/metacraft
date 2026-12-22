// Small drawings for the example pages. They stand in for the pictures that example.com does not have.
import type { ReactNode } from "react";

type Art = { width: number; height: number; art: ReactNode };

const cat = (
  <>
    <path d="M0 0h1200v630H0z" fill="#f3b63f" />
    <path d="M0 512h1200v118H0z" fill="#c9771b" />
    <path d="M850 60h230v250H850z" fill="#fdf0cf" />
    <path d="M957 60h16v250h-16zM850 176h230v14H850z" fill="#c9771b" />
    <path d="M744 556c124 26 236 8 256-78 12-54-46-70-58-26" fill="none" stroke="#474a61" strokeWidth="50" strokeLinecap="round" />
    <path d="M418 578c-40-168 34-286 182-286s224 118 182 286z" fill="#5a5e78" />
    <path d="M496 226 474 84l112 68h36l104-62-22 140z" fill="#5a5e78" />
    <ellipse cx="600" cy="240" rx="112" ry="100" fill="#5a5e78" />
    <path d="M600 330v96M548 352q52 34 104 0M536 408q64 40 128 0M528 468q72 44 144 0" fill="none" stroke="#3b3e54" strokeWidth="15" strokeLinecap="round" />
    <path d="M566 172v40M600 162v52M634 172v40" stroke="#3b3e54" strokeWidth="13" strokeLinecap="round" />
    <path d="M0 470h92c30 0 30 40 66 52 46 16 78 24 78 62H0z" fill="#b3261e" />
    <path d="M0 572h238v26H0z" fill="#fdf0cf" />
    <path d="m104 490 30-14M122 510l30-14" stroke="#fdf0cf" strokeWidth="9" strokeLinecap="round" />
  </>
);

const loaf = (
  <>
    <path d="M0 0h1200v630H0z" fill="#7b9aa3" />
    <path d="M0 470h1200v160H0z" fill="#e8dcc4" />
    <path d="M250 500h700M290 540h620" stroke="#59636a" strokeWidth="12" strokeLinecap="round" />
    <path d="M320 480c-30-190 110-300 280-300s310 110 280 300z" fill="#a8501e" />
    <path d="M430 300q60-60 110-70M560 250q80-30 120-14M470 400q130-120 290-110M620 440q110-60 190-50" fill="none" stroke="#f3dbb0" strokeWidth="18" strokeLinecap="round" />
    <path d="M1000 190h44v240a44 44 0 1 1-44 0z" fill="#fdfaf3" />
    <path d="M1014 330h16v130h-16z" fill="#b3261e" />
    <circle cx="1022" cy="468" r="24" fill="#b3261e" />
  </>
);

const bottle = (
  <>
    <path d="M0 0h1200v630H0z" fill="#cfe3d2" />
    <path d="M0 460q300-60 620-20t580-30v220H0z" fill="#7fa886" />
    <path d="M330 560q40-130 270-130t270 130z" fill="#46664c" />
    <path d="M548 96h104v58H548z" fill="#17171f" />
    <path d="M520 160h160v300q0 26-26 26H546q-26 0-26-26z" fill="#1f6f5c" />
    <path d="M520 240h160v26H520z" fill="#f0d264" />
    <path d="M546 300v130" stroke="#5fae99" strokeWidth="12" strokeLinecap="round" />
    <circle cx="960" cy="140" r="58" fill="#f0d264" />
  </>
);

const books = (
  <>
    <path d="M0 0h1200v630H0z" fill="#3b3fd8" />
    <path d="M180 100h840v530H180z" fill="#ffffff" />
    <path d="M180 100h840v64H180z" fill="#dfe0fb" />
    <path d="M240 440h90v130h-90zM370 370h90v200h-90zM500 300h90v270h-90z" fill="#3b3fd8" />
    <path d="M630 230h90v340h-90z" fill="#f4c04e" />
    <path d="M780 240h180M780 300h130M780 360h180M780 420h90" stroke="#b9bbea" strokeWidth="22" strokeLinecap="round" />
  </>
);

const person = (
  <>
    <path d="M0 0h800v800H0z" fill="#dcd3c4" />
    <path d="M120 800q20-260 280-260t280 260z" fill="#111827" />
    <path d="M340 470h120v110H340z" fill="#b98262" />
    <ellipse cx="400" cy="350" rx="130" ry="156" fill="#cf9875" />
    <path d="M262 340c-20-190 80-230 150-226 100 4 150 90 126 230-30-90-80-120-140-120s-110 30-136 116z" fill="#3a2a22" />
    <path d="M318 356h64M418 356h64" stroke="#17171f" strokeWidth="12" />
    <circle cx="350" cy="358" r="42" fill="none" stroke="#17171f" strokeWidth="10" />
    <circle cx="450" cy="358" r="42" fill="none" stroke="#17171f" strokeWidth="10" />
    <path d="M362 446q38 24 76 0" fill="none" stroke="#7d4a34" strokeWidth="10" strokeLinecap="round" />
  </>
);

const stage = (
  <>
    <path d="M0 0h1200v630H0z" fill="#5a1024" />
    <path d="m600-60 330 610H270z" fill="#8c2238" />
    <ellipse cx="600" cy="552" rx="330" ry="54" fill="#f3b63f" />
    <path d="M600 210v330M520 552q80-40 160 0" stroke="#17171f" strokeWidth="14" fill="none" strokeLinecap="round" />
    <rect x="558" y="96" width="84" height="138" rx="42" fill="#d9d9e2" />
    <path d="M558 172h84" stroke="#17171f" strokeWidth="10" />
    <path d="M600 420c-60-70-140-50-120 0s90 30 120 0c60-70 140-50 120 0s-90 30-120 0z" fill="none" stroke="#17171f" strokeWidth="12" />
  </>
);

const bowl = (
  <>
    <path d="M0 0h1200v630H0z" fill="#e9d9bd" />
    <path d="M0 0h1200v630H0z" fill="none" />
    <circle cx="600" cy="330" r="252" fill="#ffffff" />
    <circle cx="600" cy="330" r="204" fill="#c8401f" />
    <path d="M520 290q70-60 150-10t110 60q-60 70-150 20t-110-70z" fill="#e06b3f" />
    <path d="M560 240q18 26 0 50M640 390q22 20 50 10" stroke="#2f7a45" strokeWidth="16" strokeLinecap="round" fill="none" />
    <path d="M470 300 250 110" stroke="#8a8a9c" strokeWidth="26" strokeLinecap="round" />
    <ellipse cx="500" cy="326" rx="62" ry="40" transform="rotate(42 500 326)" fill="#a5a5b5" />
    <path d="m730 300 220-190" stroke="#8a8a9c" strokeWidth="26" strokeLinecap="round" />
    <ellipse cx="702" cy="324" rx="62" ry="40" transform="rotate(-42 702 324)" fill="#a5a5b5" />
  </>
);

const drawings: Record<string, Art> = {
  "offended-cat.png": { width: 1200, height: 630, art: cat },
  "proof-sourdough-cold-kitchen.png": { width: 1200, height: 630, art: loaf },
  "trail-bottle-750.png": { width: 1200, height: 630, art: bottle },
  "og.png": { width: 1200, height: 630, art: books },
  "portrait-square.png": { width: 800, height: 800, art: person },
  "unfinished-songs.png": { width: 1200, height: 630, art: stage },
  "second-spoon.png": { width: 1200, height: 630, art: bowl },
};

/** The drawing behind the picture address of an example, or null for every other address. */
export function drawingFor(address: string): Art | null {
  const [, host = "", file = ""] = address.match(/^https:\/\/([^/]*example\.com)\/(?:.*\/)?([\w-]+\.png)$/) ?? [];
  return host && Object.hasOwn(drawings, file) ? drawings[file] : null;
}

/** What stands behind the picture address: a file from the device, an example drawing, or nothing that can be shown. */
export function Shown({ url, address, alt, className }: { url: string | null; address: string; alt: string; className?: string }) {
  if (url) return <img className={className} src={url} alt={alt} data-user-content="" />;
  const drawing = drawingFor(address);
  if (!drawing) return null;
  return (
    <svg className={className} viewBox={`0 0 ${drawing.width} ${drawing.height}`} preserveAspectRatio="xMidYMid slice" {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}>
      {drawing.art}
    </svg>
  );
}
