import type { sistemasCampanha } from "../campanhas/nova/sistemas-campanha";

type Sistema = (typeof sistemasCampanha)[number]["id"];

// Defina aqui um caminho público, como "/documentos/kegane.pdf", ou um link do Drive.
export const materiaisSistemas: Partial<Record<Sistema, string>> = {};
