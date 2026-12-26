import { mixtape } from "../orbit/lifestyle";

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
