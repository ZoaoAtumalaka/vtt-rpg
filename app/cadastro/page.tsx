"use client";

import { useActionState } from "react";
import { validar } from "./actions";

export default function Cadastro() {

    const [mensagem, enviarFormulario] = useActionState(validar, "");

  return (

    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">

      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">

        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">

            <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
            CRIAR CONTA
            </h1>

            <form action={enviarFormulario} className="flex flex-col gap-4">
            
                <div className="flex flex-col gap-4">
                    <label htmlFor="nome">Nome</label>
                    <input id="nome" type="text" name="nome" required className="border border-zinc-400 bg-white text-black p-2 rounded-full"/>
                </div>

                <div className="flex flex-col gap-4">
                    <label htmlFor="email">E-mail</label>
                    <input id="email" type="email" name="email" required className="border border-zinc-400 bg-white text-black p-2 rounded-full"/>
                </div>

                <div className="flex flex-col gap-4">
                    <label htmlFor="senha">Senha</label>
                    <input id="senha" type="password" name="senha" required className="border border-zinc-400 bg-white text-black p-2 rounded-full"/>
                </div>

                <button type="submit" className="bg-white text-black rounded-full p-2">Criar Conta</button>   
                <p>{mensagem}</p>             

            </form>

        </div>

      </main>

    </div>

  );
}
