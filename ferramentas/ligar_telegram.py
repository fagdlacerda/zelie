#!/usr/bin/env python3
"""Liga o aviso de pedidos no Telegram.

Pede o token do robô (não aparece na tela nem fica salvo em arquivo do projeto),
acha o grupo, manda uma mensagem de teste e grava os dois segredos no Supabase.
Antes: o robô tem de estar no grupo e alguém ter mandado /start lá.
"""
import getpass, json, os, re, subprocess, sys, tempfile, urllib.error, urllib.request

PROJETO = "kaakfumyckotqdxiknyg"


def chamar(token, metodo, dados=None):
    req = urllib.request.Request(f"https://api.telegram.org/bot{token}/{metodo}",
                                 json.dumps(dados or {}).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.load(r)["result"]
    except urllib.error.HTTPError as e:
        if e.code in (401, 404):
            sys.exit("O Telegram não reconheceu esse token. Copie de novo do @BotFather.")
        sys.exit(f"O Telegram respondeu com erro {e.code}. Tente de novo.")
    except Exception as e:  # sem mostrar o endereço: o token faz parte dele
        sys.exit(f"Não consegui falar com o Telegram ({type(e).__name__}).")


def achar_grupos(avisos):
    grupos = {}
    for a in avisos:
        for v in a.values():
            if not isinstance(v, dict):
                continue
            c = v.get("chat", {})
            if c.get("type") in ("group", "supergroup"):
                grupos[c["id"]] = c.get("title", "sem nome")
                if a.get("my_chat_member", {}).get("new_chat_member", {}).get("status") in ("left", "kicked"):
                    grupos.pop(c["id"])
            if "migrate_to_chat_id" in v:  # o grupo mudou de número
                grupos.pop(c.get("id"), None)
    return grupos


def main():
    token = getpass.getpass("Cole o token do robô e aperte Enter (não aparece na tela): ").strip()
    if not re.fullmatch(r"\d+:[A-Za-z0-9_-]{30,}", token):
        sys.exit("Isso não parece um token. Ele é assim: números, dois pontos e várias letras.")
    robo = chamar(token, "getMe")["username"]
    print(f"Robô encontrado: @{robo}")
    grupos = list(achar_grupos(chamar(token, "getUpdates")).items())
    if not grupos:
        sys.exit(f"Não achei o grupo. Confira se @{robo} está nele, mande /start@{robo} no grupo e rode de novo.")
    n = 0
    if len(grupos) > 1:
        for i, (_, nome) in enumerate(grupos, 1):
            print(f"  {i}. {nome}")
        r = input("Número do grupo certo: ").strip()
        if not r.isdigit() or not 1 <= int(r) <= len(grupos):
            sys.exit("Número inválido.")
        n = int(r) - 1
    conversa, nome = grupos[n]
    if input(f'Mandar os avisos para o grupo "{nome}"? (s/n) ').strip().lower() not in ("s", "sim"):
        sys.exit("Nada foi gravado.")
    chamar(token, "sendMessage", {"chat_id": conversa, "text": "Teste da Zeliê: os avisos de pedidos pagos vão chegar aqui. 🛍️"})
    print("Mensagem de teste enviada. Gravando no Supabase...")
    fd, caminho = tempfile.mkstemp()  # só o dono lê; apagado logo depois
    try:
        with os.fdopen(fd, "w") as f:
            f.write(f"TELEGRAM_BOT_TOKEN={token}\nTELEGRAM_CHAT_ID={conversa}\n")
        r = subprocess.run(["npx", "supabase@latest", "secrets", "set", "--env-file", caminho, "--project-ref", PROJETO, "--yes"],
                           capture_output=True, text=True, stdin=subprocess.DEVNULL)
    finally:
        os.remove(caminho)
    if r.returncode:
        motivo = (r.stderr + r.stdout).replace(token, "[token]").strip()[-600:]
        sys.exit(f"O Supabase não gravou. Motivo:\n{motivo}")
    print("Pronto! Os dois segredos foram gravados.")


if __name__ == "__main__":
    main()
