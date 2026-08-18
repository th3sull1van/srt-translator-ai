export function themeInitScript() {
  return `(function(){try{var s=localStorage.getItem("theme");var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;if(s==="light"){r.classList.remove("dark");r.classList.add("light");}else if(s==="dark"){r.classList.remove("light");r.classList.add("dark");}else{r.classList.remove("light");if(d)r.classList.add("dark");else r.classList.remove("dark");}}catch(e){}})();`;
}
