// 对比度与色值转换工具，生成配色规范表（WCAG 2.1 AA）
(function(){
  function currentCss(){
    // 以 body 为主题变量挂载点，便于在切换主题时更新规范表
    return getComputedStyle(document.body);
  }
  let css = currentCss();
  const tokens = [
    { name: 'bg-gradient-start', var: '--bg-gradient-start' },
    { name: 'bg-gradient-mid',   var: '--bg-gradient-mid' },
    { name: 'bg-gradient-end',   var: '--bg-gradient-end' },
    { name: 'surface-1', var: '--surface-1' },
    { name: 'surface-2', var: '--surface-2' },
    { name: 'surface-3', var: '--surface-3' },
    { name: 'border',    var: '--border' },
    { name: 'primary',   var: '--primary' },
    { name: 'success',   var: '--success' },
    { name: 'warning',   var: '--warning' },
    { name: 'danger',    var: '--danger' },
    { name: 'info',      var: '--info' },
    { name: 'accent-purple', var: '--accent-purple' },
    { name: 'text-primary', var: '--text-primary' },
    { name: 'text-secondary', var: '--text-secondary' },
    { name: 'text-muted', var: '--text-muted' },
    { name: 'text-inverse', var: '--text-inverse' }
  ];

  const white = {r:255,g:255,b:255};
  const darkText = hexToRgb(css.getPropertyValue('--text-inverse').trim());

  const tbody = document.getElementById('specTable');
  function buildTable(){
    css = currentCss();
    const rows = tokens.map(t => {
      const raw = css.getPropertyValue(t.var).trim();
      const rgb = parseColor(raw);
      const hex = rgbToHex(rgb);
      const hsl = rgbToHsl(rgb);
      const cWhite = contrastRatio(rgb, white);
      const cDark  = contrastRatio(rgb, darkText);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${t.name}</td>
        <td class="sample"><div class="swatch" style="background:${hex}"></div></td>
        <td>${hex}</td>
        <td>rgb(${rgb.r}, ${rgb.g}, ${rgb.b})</td>
        <td>hsl(${hsl.h.toFixed(0)}°, ${hsl.s.toFixed(0)}%, ${hsl.l.toFixed(0)}%)</td>
        <td>
          白字：<strong>${cWhite.toFixed(2)}</strong>
          <span style="color:var(--text-muted);">（黑字：${cDark.toFixed(2)}）</span>
        </td>`;
      return tr;
    });
    tbody.innerHTML = '';
    rows.forEach(r => tbody.appendChild(r));
  }
  buildTable();
  // 对外暴露重建函数，供页面主题切换时调用
  window.rebuildSpecTable = buildTable;

  const note = document.getElementById('contrastNote');
  note.textContent = '说明：表中对比度按WCAG 2.1计算，普通文本需≥4.5。暗背景（surface/gradient）使用白色文字；明亮状态色（primary/success/warning/danger/info）采用深色文字text-inverse以确保AA可访问性。切换“配色版本”将实时更新表格。';

  // ===== 工具函数 =====
  function parseColor(raw){
    // 支持 #hex、rgb()、hsl()；此处统一转为rgb
    if(raw.startsWith('#')) return hexToRgb(raw);
    if(raw.startsWith('rgb')){
      const m = raw.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
      if(m) return {r:+m[1], g:+m[2], b:+m[3]};
    }
    if(raw.startsWith('hsl')){
      const m = raw.match(/hsl\((\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)%,\s*(\d+(?:\.\d+)?)%\)/);
      if(m) return hslToRgb({h:+m[1], s:+m[2], l:+m[3]});
    }
    // 兜底：尝试作为hex处理
    return hexToRgb(raw);
  }

  function hexToRgb(hex){
    const h = hex.replace('#','').trim();
    const full = h.length===3 ? h.split('').map(x=>x+x).join('') : h.substring(0,6);
    const r = parseInt(full.substring(0,2),16);
    const g = parseInt(full.substring(2,4),16);
    const b = parseInt(full.substring(4,6),16);
    return {r,g,b};
  }

  function rgbToHex({r,g,b}){
    const toHex = (n)=> n.toString(16).padStart(2,'0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function rgbToHsl({r,g,b}){
    const r1 = r/255, g1 = g/255, b1 = b/255;
    const max = Math.max(r1,g1,b1), min = Math.min(r1,g1,b1);
    let h=0, s=0; const l = (max+min)/2;
    if(max!==min){
      const d = max-min;
      s = l>0.5 ? d/(2-max-min) : d/(max+min);
      switch(max){
        case r1: h = (g1-b1)/d + (g1<b1?6:0); break;
        case g1: h = (b1-r1)/d + 2; break;
        case b1: h = (r1-g1)/d + 4; break;
      }
      h /= 6;
    }
    return {h: h*360, s: s*100, l: l*100};
  }

  function hslToRgb({h,s,l}){
    h/=360; s/=100; l/=100;
    if(s===0){
      const v = Math.round(l*255); return {r:v,g:v,b:v};
    }
    const q = l<0.5 ? l*(1+s) : l+s-l*s;
    const p = 2*l-q;
    function hue2rgb(p,q,t){
      if(t<0) t+=1; if(t>1) t-=1;
      if(t<1/6) return p+(q-p)*6*t;
      if(t<1/2) return q;
      if(t<2/3) return p+(q-p)*(2/3-t)*6;
      return p;
    }
    const r = Math.round(hue2rgb(p,q,h+1/3)*255);
    const g = Math.round(hue2rgb(p,q,h)*255);
    const b = Math.round(hue2rgb(p,q,h-1/3)*255);
    return {r,g,b};
  }

  function srgbToLuminance({r,g,b}){
    function toLinear(v){
      v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
    }
    const R = toLinear(r), G = toLinear(g), B = toLinear(b);
    return 0.2126*R + 0.7152*G + 0.0722*B;
  }

  function contrastRatio(a,b){
    const L1 = srgbToLuminance(a), L2 = srgbToLuminance(b);
    const light = Math.max(L1,L2), dark = Math.min(L1,L2);
    return (light + 0.05) / (dark + 0.05);
  }
})();