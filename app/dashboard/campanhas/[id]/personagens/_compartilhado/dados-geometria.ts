import type { FacesDado } from "./tipos-de-dados";

type Vetor = [number, number, number];
const produto = (a: Vetor, b: Vetor) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const subtrair = (a: Vetor, b: Vetor): Vetor => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cruzar = (a: Vetor, b: Vetor): Vetor => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function unitario(a: Vetor): Vetor {
  const norma = Math.hypot(...a);
  return [a[0]/norma, a[1]/norma, a[2]/norma];
}
const sinais = [-1, 1];
const cubo: Vetor[] = sinais.flatMap(x => sinais.flatMap(y => sinais.map((z): Vetor => [x,y,z])));
const phi = (1 + Math.sqrt(5)) / 2;
function permutar(x: number, y: number, z: number): Vetor[] {
  return [[x,y,z],[y,z,x],[z,x,y]];
}
const icosaedro = sinais.flatMap(a => sinais.flatMap(b => permutar(0,a,b*phi)));
const dodecaedro = [...cubo,...sinais.flatMap(a => sinais.flatMap(b => permutar(0,a/phi,b*phi)))];
const alturaD10 = (1-Math.cos(Math.PI/5))/(1+Math.cos(Math.PI/5));
const trapezoedro: Vetor[] = [[0,0,1],[0,0,-1],...Array.from({length:10},(_,i): Vetor => [
  Math.cos(i*Math.PI/5), Math.sin(i*Math.PI/5), i%2 ? -alturaD10 : alturaD10,
])];

function criarMalha(vertices: Vetor[]) {
  const raio = Math.max(...vertices.map(v => Math.hypot(...v)));
  const pontos = vertices.map(([x,y,z]): Vetor => [x/raio,y/raio,z/raio]);
  const faces = new Map<string,{ indices: number[]; normal: Vetor; topo: Vetor }>();
  const tolerancia = 1e-6;
  pontos.forEach((a,i) => pontos.slice(i+1).forEach((b,ib) => {
    const j = i+ib+1;
    for (const c of pontos.slice(j+1)) {
      const normalBruta = cruzar(subtrair(b,a), subtrair(c,a));
      if (Math.hypot(...normalBruta) < tolerancia) continue;
      let normal = unitario(normalBruta);
      const distancias = pontos.map(v => produto(subtrair(v,a),normal));
      if (distancias.some(d => d > tolerancia) && distancias.some(d => d < -tolerancia)) continue;
      if (distancias.some(d => d > tolerancia)) normal = [-normal[0],-normal[1],-normal[2]];
      const indices = distancias.flatMap((d,k) => Math.abs(d)<tolerancia ? [k] : []);
      const chave = indices.join(",");
      if (faces.has(chave)) continue;
      const centro = indices.reduce<Vetor>((v,k) => [
        v[0]+pontos[k][0]/indices.length, v[1]+pontos[k][1]/indices.length, v[2]+pontos[k][2]/indices.length,
      ],[0,0,0]);
      const topo = unitario(subtrair(pontos[indices[0]],centro));
      const lado = cruzar(topo,normal);
      const angulo = (k: number) => Math.atan2(produto(subtrair(pontos[k],centro),topo),produto(subtrair(pontos[k],centro),lado));
      faces.set(chave,{indices:indices.sort((p,q) => angulo(p)-angulo(q)),normal,topo});
    }
  }));
  return {pontos,faces:[...faces.values()]};
}

const malhas = {
  4: criarMalha(cubo.filter(([x,y,z]) => x*y*z > 0)),
  6: criarMalha(cubo),
  8: criarMalha(sinais.flatMap(s => permutar(s,0,0))),
  10: criarMalha(trapezoedro),
  12: criarMalha(dodecaedro),
  20: criarMalha(icosaedro),
};

export function projetarDado(faces: Exclude<FacesDado,100>, resultado: number, giro: number, direcao: number) {
  const malha = malhas[faces];
  const alvo = malha.faces[(resultado-1)%faces];
  const lado = cruzar(alvo.topo,alvo.normal);
  const horizontal = giro * direcao, vertical = giro * .67;
  const ch = Math.cos(horizontal), sh = Math.sin(horizontal);
  const cv = Math.cos(vertical), sv = Math.sin(vertical);
  function rotacionar(v: Vetor): Vetor {
    const x = produto(v,lado), y = produto(v,alvo.topo), z = produto(v,alvo.normal);
    const profundidade = z*ch-x*sh;
    return [x*ch+z*sh,y*cv-profundidade*sv,y*sv+profundidade*cv];
  }
  const pontos = malha.pontos.map(rotacionar);
  return malha.faces.flatMap(({indices,normal}, i) => {
    const face = indices.map(k => pontos[k]);
    const centro = face.reduce<Vetor>((v,p) => [v[0]+p[0]/face.length,v[1]+p[1]/face.length,v[2]+p[2]/face.length],[0,0,0]);
    const n = rotacionar(normal);
    return produto(n,subtrair([0,0,5],centro)) > 0 ? [{
      valor: i+1, luz: n[2], plano: face.map(([x,y,z]) => [5*x/(5-z), -5*y/(5-z)]),
      x: 5*centro[0]/(5-centro[2]), y: -5*centro[1]/(5-centro[2]),
    }] : [];
  });
}

export function desenharDadoLivre(ctx: CanvasRenderingContext2D, faces: Exclude<FacesDado,20>, valor: number,
  raio: number, giro: number, direcao: number, matiz: number, estilo:Acabamento={material:"classico"}) {
  function pintar(lados: Exclude<FacesDado,100>, numero: number, escala: number, modo?: "dezena" | "unidade") {
    for (const face of projetarDado(lados, numero || 10, giro, direcao)) {
      const {x,y,luz,plano} = face;
      const claro = 48+31*luz;
      const grad = ctx.createLinearGradient((x-.4)*escala,(y-.4)*escala,(x+.4)*escala,(y+.4)*escala);
      grad.addColorStop(0,`hsl(${matiz} 85% ${claro}%)`);
      grad.addColorStop(1,`hsl(${matiz-8} 69% ${claro-23}%)`);
      const contorno = new Path2D();
      plano.forEach(([p,q],i) => i ? contorno.lineTo(p*escala,q*escala) : contorno.moveTo(p*escala,q*escala));
      contorno.closePath();
      const angulo = Math.atan2(plano[1][1]-plano[0][1],plano[1][0]-plano[0][0]);
      const tinta=acabamento(ctx,contorno,grad,matiz,estilo,x*escala,y*escala,escala,angulo,luz,face.valor);
      ctx.strokeStyle = tinta.borda;
      ctx.stroke(contorno);
      if (luz < .25) continue;
      const numeroFace = modo ? face.valor%10 : face.valor;
      const texto = modo === "dezena" ? numeroFace+"0" : String(numeroFace);
      ctx.save();
      ctx.clip(contorno);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `bold ${escala*(modo ? .36 : .49)*(.6+.4*luz)}px Arial`;
      if(tinta.contorno) {
        ctx.strokeStyle="#180e12"; ctx.lineWidth=escala*.055; ctx.lineJoin="round";
        ctx.strokeText(texto,x*escala,y*escala);
      }
      ctx.fillStyle = tinta.numero;
      ctx.fillText(texto,x*escala,y*escala);
      ctx.restore();
    }
  }

  if (faces !== 100) {
    pintar(faces,valor,raio);
    return;
  }
  // No dado percentual, 00 + 0 representa 100.
  ctx.save();
  ctx.translate(-raio*.68,0);
  pintar(10,Math.floor((valor%100)/10),raio*.68,"dezena");
  ctx.translate(raio*1.36,0);
  pintar(10,valor%10,raio*.68,"unidade");
  ctx.restore();
}

export const materiais = { classico:"Clássico", metal:"Metal", cristal:"Cristal", madeira:"Madeira", sangue:"Ensanguentado" };
export type Material = keyof typeof materiais;
export type Acabamento = { material:Material; cor?:string };

// Mistura em RGB para conservar também a saturação e a luminosidade da cor escolhida.
function tingir(hex:string, luz:number) {
  const n = parseInt(hex.slice(1),16);
  const canal = (c:number) => Math.round((c & 255)*(1-Math.abs(luz))+255*Math.max(0,luz));
  return `rgb(${canal(n>>16)},${canal(n>>8)},${canal(n)})`;
}

// O contorno da face já está no contexto. O eixo da textura acompanha a aresta durante o giro.
export function acabamento(ctx:CanvasRenderingContext2D, caminho:Path2D, base:CanvasGradient, matiz:number,
  estilo:Acabamento, x:number, y:number, raio:number, angulo:number, luz:number, indice:number) {
  const {material,cor} = estilo;
  const tinta = cor ?? ({metal:"#96a4b7",cristal:"#329bec",madeira:"#ad602e",sangue:"#d6c4ab",classico:"#dec190"})[material];
  const tom = (v:number) => tingir(tinta,Math.max(-.92,Math.min(.96,v+(luz-.7)*.5)));
  ctx.save();
  ctx.lineJoin="round";
  let borda = cor ? tom(-.54) : `hsl(${matiz} 63% 38%)`;
  let numero = `hsl(${matiz} 68% 11%)`;
  if (material==="classico" && !cor) {
    ctx.fillStyle=base;
    ctx.fill(caminho);
  } else {
    ctx.save();
    ctx.clip(caminho);
    ctx.translate(x,y);
    ctx.rotate(angulo + indice*.71);
    ctx.scale(raio,raio);
    const grad=ctx.createLinearGradient(-.65,-.5,.65,.5);
    const faixas = material==="metal" ? [-.78,.19,.9,-.12,-.78,-.34,.64,-.43]
      : material==="cristal" ? [.84,.04,-.68,-.14,.69] : [.48,.02,-.5];
    faixas.forEach((v,i)=>grad.addColorStop(i/(faixas.length-1),tom(v)));
    ctx.fillStyle=grad;
    ctx.fillRect(-3,-3,6,6);
    borda=tom(material==="cristal" ? .74 : -.65);
    if (material==="madeira") {
      ctx.lineWidth=.018;
      for(let i=-8;i<=8;i++){
        const h=i*.13;
        ctx.strokeStyle=i%3 ? "#39170680" : "#ffd39788";
        ctx.beginPath();
        ctx.moveTo(-1.5,h);
        ctx.bezierCurveTo(-.55,h+.32,.18,h-.32*Math.cos(i*.55),1.5,h+.05);
        ctx.stroke();
      }
    } else if (material==="sangue") {
      ctx.fillStyle="#760317";
      ctx.beginPath();
      ctx.moveTo(-1,-.33);
      ctx.bezierCurveTo(-.2,.19,.2,-.8,1,-.17);
      ctx.lineTo(1,-2); ctx.lineTo(-1,-2); ctx.fill();
      for(let i=0;i<12;i++){
        const u=Math.sin(indice*19+i*7)*.61,v=Math.cos(i*3+indice)*.58;
        ctx.fillStyle=i%2 ? "#b3081e" : "#59000e";
        ctx.beginPath();
        ctx.ellipse(u,v,.016+i*.004,.026+(i%4)*.038,.24,0,Math.PI*2);
        ctx.fill();
      }
    } else if(material==="cristal"){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        ctx.fillStyle=i%2 ? "#eeffff46" : "#00194d3a";
        ctx.beginPath(); ctx.moveTo(.16,-.15);
        ctx.lineTo(2*Math.cos(a),2*Math.sin(a));
        ctx.lineTo(2*Math.cos(a+1.05),2*Math.sin(a+1.05)); ctx.fill();
      }
    }
    ctx.restore();
    // A textura usa caminhos próprios. O chamador redesenha o polígono para a borda.
    numero="#fff8e7";
  }
  ctx.restore();
  return {borda,numero,contorno:material!=="classico" || !!cor};
}
