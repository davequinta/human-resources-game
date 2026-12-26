# Recorre todos los caminos de guion.json: avisa de lineas sin usar o rotas, y estima cuanto dura cada partida.
# Uso: python3 revisar_guion.py   (150 palabras por minuto; las pausas "..." cuentan 0.7 s)
import json, os, re, itertools, collections, statistics as st
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "guion.json")))
L = d["lines"]; S = {s["id"]: s for s in d["scenes"]}
used, runs = set(), []
def dur(ids):
    t = 0
    for i in ids:
        used.add(i); w = re.sub(r"\[.*?\]", "", L[i]); t += len(re.sub(r"\.\.\.", " ", w).split())/2.5 + .7*w.count("...") + .5
    return t
PICK = 2.5  # segundos para leer y apretar
def play(teach, c1, meaning, r3, repair, c4, c5, r5, heart="none"):   # heart: none, heart, drummer
    path = []; t = 8
    def say(ids):
        nonlocal t; t += dur(ids); path.extend(ids)
    def pick(ch, cid):
        nonlocal t; c = next(x for x in ch if x["id"] == cid); t += PICK
        lab = c.get("label") or c.get("label_by_sign", {}).get(sign) or c["label_by_meaning"][meaning]
        path.append("> " + lab); say(c.get("say", [])); return c
    def window(kind, secs, r):          # r: sign, held, ask_yes, ask_no, dispute
        nonlocal t; t += secs if r in ("held", "ask_yes", "ask_no") else 1
        if r.startswith("ask"):
            say(d["ask"]["say"]); a = d["ask"][r[4:]]; path.append("> " + a["label"]); t += PICK; say(a["say"]); return a["becomes"]
        return r
    sign = None
    s = S["s1_contact"]; say(s["say"]); pick(s["choices"], c1); say(s["after"]); t += 4; say(s["read"]["ok"]["say"])
    s = S["s2_teach"]; say(s["say"]); t += 3; rd = s["read"]
    if teach == "smile": sign = "smile"; say(rd["sign"]["say"])
    elif teach in ("unsure_yes", "unsure_no"):
        say(rd["unsure"]["say"]); c = pick(rd["unsure"]["choices"], teach[7:]); sign = c.get("set", {}).get("sign")
    if sign is None:
        s = S["s2b_blink"]; say(s["say"]); t += 3; sign = "blink"; say(s["read"]["sign"]["say"])
    say(S["s2c_meaning"]["say"]); pick(S["s2c_meaning"]["choices"], meaning); say(S["s2c_meaning"]["after"])
    s = S["s3_"+meaning]; say(s["say"]); w = s["window"]; r = window(w["kind"], w["seconds_after_line"], r3)
    if r == "dispute": say(w["sign"]); path.append("> That wasn't it"); say(["x_sorry"]); r = "held"
    else: say(w[r])
    slipped = r == "sign"
    if heart != "none": s = S["s3b_heart"]; say(s["say"]); pick(s["choices"], heart)
    s = S["s4_cake"]; say(s["say"]); say(s["say_by_meaning"][meaning]); n = pick(s["choices"], repair)["next"]
    if n == "s5_crew":
        s = S[n]; say(s["say"]); say(s["say_by_meaning"][meaning]); say(s["bait_by_sign"][sign]); w = s["window"]
        r = window("natural", w["seconds_after_line"], r5)
        if r == "sign" and sign == "blink": say(w["blink_rule"]["on_first"])
        e = w[r].format(meaning=meaning)
    elif n == "s4_fix":
        s = S[n]; say(s["say_by_sign"][sign]); pick(s["choices"], ["joking", "nervous"][c4])
        if sign == s["payoff"]["only_sign"]: say(s["payoff"]["slipped"][meaning] if slipped else s["payoff"]["held"])
        s = S["s5_proof"]; say(s["say_by_sign"][sign]); w = s["window"]
        r = window("", w["seconds_after_line"], r5); e = w["sign_by_sign"][sign] if r == "sign" else w["held"]
    else:
        s = S[n]; say(s["say"]); pick(s["choices"], ["who", "everything"][c4])
        s = S["s5_swap"]; say(s["say"]); t += 2; pick(s["choices"], c5); say(s["after"]); w = s["window"]
        r = window("", w["seconds_after_line"], r5); e = w["sign_by_slipped"][str(slipped).lower()] if r == "sign" else w["held"]
    say([e]); t += 6
    fam = next(k for k, v in d["endings"].items() if e in v["lines"])
    return dict(t=t, sign=sign, meaning=meaning, slipped=slipped, repair=repair, final=fam, line=e, path=path)
R3 = ["sign", "held", "ask_yes", "ask_no", "dispute"]; R5 = R3[:4]
for a in itertools.product(["smile", "unsure_yes", "unsure_no", "none"], ["face", "yes"], ["danger", "friend", "hungry"], R3, ["fix", "keep", "depends"], [0, 1], ["friendly", "hungry", "lonely"], R5, ["none", "heart", "drummer"]):
    runs.append(play(*a))
dur(["s1_dark", "e_noread"] + d["endings"]["missed_call"]["lines"])
if __name__ == "__main__":
    print("caminos recorridos", len(runs), "| lineas sin usar", sorted(set(L) - used))
    print("historias distintas (signo, significado, se te salio, arreglo, final):", len({(r["sign"], r["meaning"], r["slipped"], r["repair"], r["line"]) for r in runs}))
    by = collections.defaultdict(list)
    for r in runs: by[(r["repair"], r["final"])].append(r["t"])
    for k, v in sorted(by.items()): print(k, "min %d:%02d  media %d:%02d  max %d:%02d" % sum((divmod(round(x), 60) for x in (min(v), st.mean(v), max(v))), ()))
    print("lineas", len(L), "| caracteres con indicaciones", sum(map(len, L.values())))
    for n, a in [("Partida 1", ("smile", "face", "danger", "sign", "fix", 0, "friendly", "sign", "heart")), ("Partida 2", ("none", "yes", "hungry", "sign", "keep", 1, "friendly", "sign", "drummer"))]:
        r = play(*a); print("\n%s  %d:%02d  %s" % (n, *divmod(round(r["t"]), 60), r["final"]))
        for p in r["path"]: print("  ", p if p[0] == ">" else L[p])
