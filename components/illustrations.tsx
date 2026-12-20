import { mixtape } from "../orbit/lifestyle";

export function Wordmark() {
  return <svg className="wordmark" viewBox="0 0 162 54" fill="none" stroke="currentColor" strokeWidth="2.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 15C4 9 42 5 49 7C43 14 11 32 6 39Q22 33 48 34M23 24l17-4"/>
    <path d="M48 20c-5-2-16 17-8 15 6-1 13-17 8-15-3 1-1 12 13 1l-7 13c8-10 18-20 14-10s-4 14 9 1"/>
    <path d="M86 23c-1-8-19 13-12 12 5-1 13-13 13-13C84 32 76 53 66 51c-7-4 19-17 31-28l-6 12c11-14 14-15 15-13 0 1 1 5 7 1"/>
    <path d="M116 21c-15 26 3 11 11-1-4 7-11 26 12 1-6 10-15 22 17 4M44 43Q97 34 149 40" />
    <path d="M143 5q-1 7 6 7-8 0-10 8 2-8-5-8 7 0 9-7Z" strokeWidth="1" fill="currentColor"/>
  </svg>;
}

export function Flight() {
  return <svg className="flight" aria-hidden="true" viewBox="0 0 192 97" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 90C26 91 66 65 61 52C54 35 23 74 65 72C88 71 107 54 124 37" strokeDasharray="4 5.5" strokeWidth="1.55"/>
    <g strokeWidth="2"><path d="m119 24 61-18-26 46-10-18-25-10Z" fill="#fffdf6"/>
    <path d="m144 34 36-28-47 23 4 15 9-6" fill="#c2dccc"/>
    <path d="m144 34-7 10"/></g>
  </svg>;
}

export function Cover({ track }: { track: typeof mixtape[number] }) {
  return <svg width="40" height="40" aria-hidden="true" viewBox="0 0 44 44" fill={track.ink}>
    <rect width="44" height="44" fill={track.color}/>
    {track.id === "trent" && <>
      <circle cx="27" cy="15" r="8" fill="#fff7d6"/>
      <path d="M0 27 15 12 29 33 39 17 44 21V44H0Z" fill="#b05339"/>
      <path d="m0 39 13-14 6 5 9-9 16 11v12H0Z"/>
    </>}
    {track.id === "coldplay" && <>
      <rect width="44" height="44" fill="#243a53"/>
      <path d="M22 3q1 18 18 19-17 0-18 19-1-19-19-19Q21 21 22 3Z" fill={track.color}/>
      <circle cx="35" cy="9" r="2" fill="white"/><circle cx="8" cy="32" r="1" fill="white"/>
    </>}
    {track.id === "sun" && <>
      <circle cx="16" cy="21" r="12" fill="#fef7ea"/><circle cx="28" cy="24" r="12" fill="#66538d" opacity=".77"/>
    </>}
    {track.id === "jay" && <>
      <circle cx="23" cy="17" r="10" fill="#ffe399"/>
      <path d="M-2 25Q16 18 44 32v12H0Z" fill="#407c68"/>
      <path d="M-1 36q31-12 49-10v19H0Z"/>
    </>}
    {track.id === "landy" && <>
      <path d="M0 31Q28 29 44 8V44H0Z" fill="#4788ab"/>
      <path d="M0 40Q24 38 44 19V44H0Z" fill="#275676"/>
      <path d="M4 12q4-3 7 0 3-5 7-5M16 21q3-3 6-2 2-4 5-4" stroke="white" strokeWidth="2" fill="none"/>
    </>}
  </svg>;
}
