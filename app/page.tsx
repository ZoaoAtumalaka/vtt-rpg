import Image from "next/image";
import Link from "next/link";

const sistemas = [
  {
    nome: "Jujutsu Kaisen Kegare",
    estado: null,
    descricao: "Campanhas de feiticeiros e maldições, com fichas de técnica, inventário e progressão.",
    imagem: "/imgs/vtt-sistemas/jujutsu-capa.webp",
    alt: "Uma rua à meia-noite iluminada por um arco de energia violeta",
    tom: "violeta",
  },
  {
    nome: "Yacidia RPG",
    estado: "Em desenvolvimento",
    descricao: "Um sistema autoral em preparação, com ficha e regras próprias.",
    imagem: "/imgs/vtt-sistemas/yacidia_foda.jpg",
    alt: "Ruínas de pedra à beira da água, entre névoa azul e luz dourada",
    tom: "verde",
  },
] as const;

const etapas = [
  {
    titulo: "Crie ou entre em uma campanha",
    descricao: "Mestres criam a campanha e compartilham o convite. Jogadores entram usando o código.",
  },
  {
    titulo: "Monte seu personagem",
    descricao: "Preencha a ficha do sistema e deixe talentos, equipamentos e anotações no mesmo lugar.",
  },
  {
    titulo: "Acompanhe a sessão",
    descricao: "Registre recursos e experiência. O mestre pode ver o resumo de todos os personagens da campanha.",
  },
];

export default function Inicio() {
  return (
    <div className="vtt-inicio-pagina">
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

        <section className="vtt-inicio-comoFunciona" aria-labelledby="titulo-como-funciona">
          <h2 id="titulo-como-funciona">Da campanha à sessão</h2>
          <ol className="vtt-inicio-gradeEtapas">
            {etapas.map(({ titulo, descricao }) => (
              <li key={titulo}>
                <h3>{titulo}</h3>
                <p>{descricao}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
