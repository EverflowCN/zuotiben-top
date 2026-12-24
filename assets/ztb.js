const root=document.documentElement;function theme(dark){root.classList.toggle('dark',dark);try{localStorage.setItem('ztb-theme',dark?'dark':'light')}catch{}}
document.getElementById('efmode').onclick=()=>theme(!root.classList.contains('dark'));
for(const a of document.querySelectorAll('.efbar nav a'))if(a.pathname===location.pathname)a.setAttribute('aria-current','page')