MP={"en":"Estació del Nord, C/ d'Alí Bei 80, 08013 Barcelona (Metro L1 Arc de Triomf). Please arrive 15 minutes early.",
"fr":"Estació del Nord, C/ d'Alí Bei 80, 08013 Barcelone (métro L1 Arc de Triomf). Arrivez 15 minutes avant.",
"ca":"Estació del Nord, C/ d'Alí Bei 80, 08013 Barcelona (Metro L1 Arc de Triomf). Arribeu 15 minuts abans.",
"it":"Estació del Nord, C/ d'Alí Bei 80, 08013 Barcellona (metro L1 Arc de Triomf). Arriva 15 minuti prima."}
# Shared table labels and photo credit bits: Spanish -> en, fr, ca, it
SHARED={"De un vistazo":("At a glance","En un coup d'œil","D'un cop d'ull","In breve"),
"Dato":("Item","Information","Dada","Voce"),"Detalle":("Details","Détail","Detall","Dettaglio"),
"Destino":("Destination","Destination","Destinació","Destinazione"),"Horario":("Schedule","Horaires","Horari","Orari"),
"Tiempo libre":("Free time","Temps libre","Temps lliure","Tempo libero"),"Incluido":("Included","Inclus","Inclòs","Incluso"),
"Por tu cuenta":("On your own","À votre charge","Pel teu compte","A tuo carico"),"Documentación":("Documents","Documents","Documentació","Documenti"),
"La ruta":("The route","L'itinéraire","La ruta","Il percorso"),"Bueno saber":("Good to know","Bon à savoir","Bo de saber","Da sapere"),
"Créditos de las fotos":("Photo credits","Crédits photos","Crèdits de les fotos","Crediti fotografici"),
", vía Wikimedia Commons.":(", via Wikimedia Commons.",", via Wikimedia Commons.",", via Wikimedia Commons.",", via Wikimedia Commons."),
"Public domain":("Public domain","Domaine public","Domini públic","Pubblico dominio"),
"Duración":("Duration","Durée","Durada","Durata"),"Dificultad":("Difficulty","Difficulté","Dificultat","Difficoltà"),
"Lo que veremos":("What we'll see","Ce que nous verrons","Què veurem","Cosa vedremo"),
"DNI o pasaporte en vigor":("Valid ID card or passport","Carte d'identité ou passeport en cours de validité","DNI o passaport vigent","Carta d'identità o passaporto validi")}
ITIN={"Salida desde Barcelona":("Departure from Barcelona","Départ de Barcelone","Sortida des de Barcelona","Partenza da Barcellona"),
"Regreso a Barcelona":("Return to Barcelona","Retour à Barcelone","Tornada a Barcelona","Ritorno a Barcellona"),
"Llegada a Barcelona":("Arrival in Barcelona","Arrivée à Barcelone","Arribada a Barcelona","Arrivo a Barcellona"),
"Nos vemos en el punto de encuentro 15 minutos antes. El autocar sale puntual.":("Meet at the meeting point 15 minutes early. The coach leaves on time.","Rendez-vous au point de rencontre 15 minutes avant. L'autocar part à l'heure.","Ens trobem al punt de trobada 15 minuts abans. L'autocar surt puntual.","Ci vediamo al punto d'incontro 15 minuti prima. Il pullman parte puntuale."),
"Hora aproximada, según el tráfico.":("Approximate time, depending on traffic.","Heure approximative, selon la circulation.","Hora aproximada, segons el trànsit.","Orario indicativo, secondo il traffico.")}
LANGS=("en","fr","ca","it")
def build(ID, ES, D, X, I=(), F=(), itin_es=(), extra_mp=True):
    """ES: Spanish strings unique to this tour; D[L]: their translations. X[L]: direct fields.
    itin_es: list of (title, body) Spanish; X[L]['itin'] may hold None to use ITIN table."""
    T={}
    for k,L in enumerate(LANGS):
        x=dict(X[L]); t={}
        for f in ("summary","highlights","inclusions","exclusions","packing_list","excerpt"):
            if f in x: t[f]=x[f]
        if extra_mp: t["meeting_point"]=MP[L]
        if I:
            its=x.get("itin",[None]*len(I))
            out={}
            for n,iid in enumerate(I):
                es_t, es_b = itin_es[n]
                tt = its[n][0] if its[n] and its[n][0] else ITIN[es_t][k]
                bb = (its[n][1] if its[n] and len(its[n])>1 and its[n][1] is not None else (ITIN[es_b][k] if es_b else None))
                out[iid]=(tt,bb)
            t["itin"]=out
        if F: t["faq"]=dict(zip(F,x["faq"]))
        assert len(D[L])==len(ES),(L,len(D[L]),len(ES))
        pairs=list(zip(ES,D[L]))+[(es,v[k]) for es,v in SHARED.items()]
        t["desc"]=pairs; T[L]=t
    return T
