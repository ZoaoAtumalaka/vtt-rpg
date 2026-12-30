"use client";

import dynamic from "next/dynamic";

export default dynamic(() => import("./tabuleiro"), {
  ssr: false,
  loading: () => <p>Preparando mesa…</p>,
});
