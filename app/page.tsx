import Image from "next/image";
import Link from "next/link";
import styles from "./rodape-inicio.module.css";

const sistemas = [
  {
    nome: "Jujutsu Kaisen Kegare",
    estado: null,
    descricao: "Campanhas de feiticeiros e maldições, com fichas de técnica, inventário e progressão.",
    imagem: "/imgs/vtt-sistemas/jujutsu-capa.webp",
    alt: "",
    tom: "violeta",
  },
  {
    nome: "Yacidia RPG",
    estado: "Em teste",
    descricao: "Sistema autoral com criação guiada, ficha de técnica de assinatura e rolagens com dados de maestria.",
    imagem: "/imgs/vtt-sistemas/yacidia_foda.jpg",
    alt: "",
    tom: "verde",
  },
] as const;

const recursos = [
  {
    titulo: "Campanhas por convite",
    descricao: "O mestre cria a campanha, escolhe o sistema e compartilha um código para reunir os jogadores.",
  },
  {
    titulo: "Criação guiada e fichas editáveis",
    descricao: "Monte o personagem em etapas. A ficha reúne retrato, atributos, perícias, técnica, inventário e anotações do personagem.",
  },
  {
    titulo: "Rolagens ao vivo",
    descricao: "Role atributos e perícias pela ficha ou escolha dados livres. A mesa vê a animação e pode rever o lançamento no histórico.",
  },
  {
    titulo: "Recursos da mesa em tempo real",
    descricao: "O mestre acompanha os recursos do grupo no painel, como PV, energia amaldiçoada e determinação em Kegare, ou Vida e Brasa em Yacidia.",
  },
  {
    titulo: "Condições e progressão em Kegare",
    descricao: "Aplique condições, acompanhe efeitos por rodada e veja como eles afetam os testes. A ficha também registra experiência e talentos adquiridos.",
  },
  {
    titulo: "Mundo e ferramentas do mestre",
    descricao: "Compartilhe páginas do mundo com os jogadores. O mestre tem anotações privadas e pode consultar as regras no Escudo do Mestre.",
  },
];

export default function Inicio() {
  return (
    <div className="vtt-inicio-pagina" id="inicio">
      <header className="vtt-inicio-cabecalho">
        <nav className="vtt-inicio-barra" aria-label="Navegação principal">
          <p className="vtt-inicio-marca" aria-label="VTTETAS, página inicial">
            VT<span>TETAS </span> ( ๏ )( ๏ )
          </p>

          <div className="vtt-inicio-acoes">
            <Link className="vtt-inicio-login" href="/login">Login</Link>
            <Link className="vtt-inicio-botao" href="/cadastro">Cadastrar</Link>
          </div>
        </nav>
      </header>

      <main className="vtt-inicio-conteudo">
        <section className="vtt-inicio-apresentacao" aria-labelledby="titulo-inicio">
          <h1 id="titulo-inicio">
            Apenas para os jogadores mais <span>tetudos</span>
          </h1>
          <p> O VTTETAS é a mesa virtual fodastica do nosso grupo. Crie campanhas, monte fichas e acompanhe a evolução dos personagens entre uma sessão e outra. </p>
        </section>

        <div className="vtt-inicio-dados" aria-hidden="true">
          {["d4", "d6", "d8", "d10", "d12", "d20"].map((dado) => (
            <Image
              key={dado}
              src={`/imgs/${dado}.png`}
              alt=""
              width={100}
              height={100}
            />
          ))}
        </div>

        <section className="vtt-inicio-sistemas" id="sistemas" aria-labelledby="titulo-sistemas">
          <div className="vtt-inicio-tituloSecao">
            <h2 id="titulo-sistemas">Sistemas</h2>
            <p>Conheça as fichas do VTTETAS.</p>
          </div>

          <div className="vtt-inicio-gradeSistemas">
            {sistemas.map((sistema) => (
              <article
                key={sistema.nome}
                className="vtt-inicio-cartao"
                data-tom={sistema.tom}
              >
                <div className="vtt-inicio-arte">
                  <Image
                    src={sistema.imagem}
                    alt={sistema.alt}
                    width={1400}
                    height={933}
                    style={{
                      display: "block",
                      width: "100%",
                      maxWidth: "100%",
                      height: "auto",
                      aspectRatio: "16 / 9",
                      objectFit: "cover",
                    }}
                    sizes="(max-width: 680px) 100vw, (max-width: 1150px) 50vw, 540px"
                  />
                </div>

                <div className="vtt-inicio-info">
                  <div className="vtt-inicio-linhaSistema">
                    <h3>{sistema.nome}</h3>
                    {sistema.estado && <p className="vtt-inicio-estado">{sistema.estado}</p>}
                  </div>
                  <p className="vtt-inicio-descricao">{sistema.descricao}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="vtt-inicio-comoFunciona" id="recursos" aria-labelledby="titulo-como-funciona">
          <h2 id="titulo-como-funciona">Da campanha à sessão</h2>
          <ul className="vtt-inicio-gradeEtapas">
            {recursos.map(({ titulo, descricao }) => (
              <li key={titulo}>
                <h3>{titulo}</h3>
                <p>{descricao}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={styles.rodape}>
        <div className={styles.conteudo}>
          <div className={styles.identidade}>
            <a href="#inicio" className="vtt-inicio-marca" aria-label="VTTETAS, voltar ao início">
              VT<span>TETAS </span> ( ๏ )( ๏ )
            </a>
            <p>Mesa virtual para campanhas de RPG.</p>
          </div>
          <nav className={styles.links} aria-label="Rodapé">
            <a href="#sistemas">Sistemas</a>
            <a href="#recursos">Recursos</a>
            <Link href="/login">Entrar</Link>
          </nav>
          <Link className="vtt-inicio-botao" href="/cadastro">Criar conta</Link>
        </div>
      </footer>
    </div>
  );
}
