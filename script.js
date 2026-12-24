
var SUPABASE_URL = "https://cvvvifszuiebdvlawcsh.supabase.co";
var SUPABASE_KEY = "sb_publishable_u5D_iR28rDHVUxzsayBaIg_HXUBGofO";

var PRECO = 32;

var CONGS = [
    "Alto do Progresso",
    "Alto da Brasileira",
    "Alto do Refúgio",
    "Córrego da Areia",
    "Avenida Josélia",
    "Alto do Formoso",
    "Alto do Reservatório",
    "Córrego do Inácio",
    "Alto Doutor Caeté",
    "Córrego do Joaquim"
];

var db = null;
var tm = null;
var canal = null;

var S = {
    people: [],
    ens: [],
    sel: 0
};

var $ = function(i) {
    return document.getElementById(i);
};

function brl(v) {
    return "R$ " + Number(v).toFixed(2).replace(".", ",");
}

function pago(p) {
    return p.pagos.reduce(function(a, b) {
        return a + b.v;
    }, 0);
}

function esc(s) {
    var d = document.createElement("div");
    d.textContent = s || "";
    return d.innerHTML;
}

var STN = {
    conf: "Confirmado",
    duv: "Em dúvida",
    des: "Desistiu"
};

function freq(p) {
    var n = S.ens.length;

    if (!n) return "–";

    var c = S.ens.filter(function(e) {
        return e.pres.indexOf(p.id) > -1;
    }).length;

    return c + "/" + n;
}

function badge(p) {
    var f = pago(p);

    if (f >= PRECO) {
        return '<span class="bd ok">Pago</span>';
    }

    if (f > 0) {
        return '<span class="bd warn">Parcial · falta ' +
            brl(PRECO - f) + '</span>';
    }

    return '<span class="bd bad">Devendo ' +
        brl(PRECO) + '</span>';
}

function summary() {
    var ativos = S.people.filter(function(p) {
        return p.st !== "des";
    });

    var arr = S.people.reduce(function(a, p) {
        return a + pago(p);
    }, 0);

    var falta = ativos.reduce(function(a, p) {
        return a + Math.max(0, PRECO - pago(p));
    }, 0);

    var ent = S.people.filter(function(p) {
        return p.ent;
    }).length;

    var conf = S.people.filter(function(p) {
        return p.st === "conf";
    }).length;

    $("sum").innerHTML = [
        [brl(arr), "arrecadado"],
        [brl(falta), "falta receber"],
        [ent + " de " + ativos.length, "camisas entregues"],
        [conf, "confirmados"]
    ].map(function(x) {
        return '<div class="box"><b>' + x[0] +
            '</b><span>' + x[1] + '</span></div>';
    }).join("");

    var t = {};

    ativos.forEach(function(p) {
        t[p.tam] = (t[p.tam] || 0) + 1;
    });

    $("sizes").innerHTML = "Camisas para pedir: " +
        ["PP", "P", "M", "G", "GG", "EG"]
        .filter(function(k) {
            return t[k];
        })
        .map(function(k) {
            return "<b>" + k + "</b> " + t[k];
        }).join(" · ");
}

function conglist() {
    var c = CONGS.slice();

    S.people.forEach(function(p) {
        if (c.indexOf(p.cong) < 0) {
            c.push(p.cong);
        }
    });

    return c;
}

function filters() {
    var cur = $("fc").value;

    $("fc").innerHTML =
        '<option value="">Todas as congregações</option>' +
        conglist().map(function(c) {
            return '<option>' + esc(c) + '</option>';
        }).join("");

    $("fc").value = cur;

    $("cgs").innerHTML = conglist().map(function(c) {
        return '<option value="' + esc(c) + '">';
    }).join("");
}

function rows() {
    var q = $("q").value.toLowerCase();
    var c = $("fc").value;
    var s = $("fs").value;

    var l = S.people.filter(function(p) {
        if (q && p.nome.toLowerCase().indexOf(q) < 0) return false;
        if (c && p.cong !== c) return false;
        if (s === "dev" && pago(p) >= PRECO) return false;
        if (s === "ok" && pago(p) < PRECO) return false;
        if (s === "sec" && !p.sec) return false;
        if (s === "ent" && (p.ent || p.st === "des")) return false;

        return true;
    });

    if (!l.length) {
        $("tb").innerHTML =
            '<tr><td colspan="7" class="empty">' +
            'Nenhuma pessoa encontrada. Mude o filtro ou adicione alguém.' +
            '</td></tr>';

        return;
    }

    $("tb").innerHTML = l.map(function(p) {
        var wa = p.tel
            ? '<a class="wa" target="_blank" rel="noopener" href="https://wa.me/55' +
              p.tel.replace(/\D/g, "") + '">WhatsApp</a>'
            : '<span class="cg">sem telefone</span>';

        var warn = p.ent && pago(p) < PRECO
            ? '<span class="alert">entregue sem quitar</span>'
            : "";

        return '<tr>' +
            '<td><div class="nm">' + esc(p.nome) +
            (p.sec ? '<span class="bd sec">Secretário</span>' : '') +
            '</div><div class="cg">' + esc(p.cong) + ' · ' + wa + '</div></td>' +

            '<td data-l="Tamanho">' + esc(p.tam) + '</td>' +

            '<td data-l="Pagamento">' + badge(p) + '</td>' +

            '<td class="fr" data-l="Presença">' + freq(p) + '</td>' +

            '<td data-l="Situação"><select data-st="' + p.id + '">' +
            Object.keys(STN).map(function(k) {
                return '<option value="' + k + '"' +
                    (p.st === k ? " selected" : "") +
                    '>' + STN[k] + '</option>';
            }).join("") +
            '</select></td>' +

            '<td data-l="Entregue"><input type="checkbox" data-en="' +
            p.id + '"' + (p.ent ? " checked" : "") +
            ' aria-label="Camisa entregue">' + warn + '</td>' +

            '<td>' +
            '<button class="btn ghost sm" data-pg="' + p.id + '">Pagamento</button> ' +
            '<button class="btn ghost sm" data-ed="' + p.id + '">Editar</button> ' +
            '<button class="btn ghost sm" data-sc="' + p.id + '">' +
            (p.sec ? 'Tirar tag' : 'Tag secretário') + '</button> ' +
            '<button class="btn ghost sm del" data-del="' + p.id + '">Excluir</button>' +
            '</td></tr>';
    }).join("");
}

function rehearsals() {
    $("rehs").innerHTML = S.ens.map(function(e) {
        var d = e.data.split("-");

        return '<button class="chip' +
            (e.id === S.sel ? " on" : "") +
            '" data-e="' + e.id + '">' +
            d[2] + "/" + d[1] + '</button>';
    }).join("") +
    '<button class="btn sm" id="newr">Novo ensaio</button>';

    var e = S.ens.filter(function(x) {
        return x.id === S.sel;
    })[0];

    if (!e) {
        $("rbody").innerHTML =
            '<div class="empty">Crie o primeiro ensaio para marcar presenças.</div>';
        return;
    }

    var list = S.people.filter(function(p) {
        return p.st !== "des";
    });

    $("rbody").innerHTML =
        '<p class="fr">' + e.pres.length +
        ' presentes de ' + list.length +
        '. Toque no nome para marcar.</p>' +

        '<div class="plist">' +
        list.map(function(p) {
            var on = e.pres.indexOf(p.id) > -1;

            return '<div class="pi' + (on ? " on" : "") +
                '" data-pr="' + p.id + '">' +
                '<input type="checkbox" tabindex="-1"' +
                (on ? " checked" : "") + '>' +
                '<div><div class="nm">' + esc(p.nome) +
                '</div><div class="cg">' + esc(p.cong) +
                ' · ' + freq(p) + '</div></div></div>';
        }).join("") +
        '</div>';
}

function fdata(s) {
    if (!s) return "–";

    var d = s.split("-");

    return d[2] + "/" + d[1] + "/" + d[0];
}

function delivered() {
    var l = S.people.filter(function(p) {
        return p.ent;
    });

    var por = conglist().map(function(c) {
        var tot = S.people.filter(function(p) {
            return p.cong === c && p.st !== "des";
        }).length;

        var e = l.filter(function(p) {
            return p.cong === c;
        }).length;

        return '<span class="chip">' + esc(c) +
            ': <b>' + e + '/' + tot + '</b></span>';
    }).join("");

    var tb = l.length
        ? '<div class="tw"><table><thead><tr>' +
          '<th>Nome</th><th>Congregação</th><th>Tam.</th>' +
          '<th>Pagamento</th><th>Entregue em</th><th></th>' +
          '</tr></thead><tbody>' +

          l.map(function(p) {
              return '<tr><td class="nm">' + esc(p.nome) +
                  '</td><td>' + esc(p.cong) +
                  '</td><td>' + esc(p.tam) +
                  '</td><td>' + badge(p) +
                  '</td><td class="fr">' + fdata(p.entd) +
                  '</td><td><button class="btn ghost sm" data-un="' +
                  p.id + '">Desfazer</button></td></tr>';
          }).join("") +

          '</tbody></table></div>'

        : '<div class="empty">Nenhuma camisa entregue ainda. Marque Entregue na aba Pessoas.</div>';

    $("dbody").innerHTML =
        '<p class="fr">' + l.length +
        ' camisas entregues. Por congregação (entregues de confirmados e em dúvida):</p>' +
        '<div class="rehs">' + por + '</div>' + tb;
}

function render() {
    summary();
    filters();
    rows();
    rehearsals();
    delivered();
}

function find(id) {
    return S.people.filter(function(p) {
        return p.id == id;
    })[0];
}

var gid = null;
var eid = null;

function erro(m) {
    var e = $("err");
    e.textContent = m || "";
    e.hidden = !m;
}

function hoje() {
    var d = new Date();
    var local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

function pagList() {
    var p = find(gid);

    $("g_i").textContent =
        p.nome + " · pago " + brl(pago(p)) +
        " de " + brl(PRECO);

    $("g_l").innerHTML = p.pagos.length
        ? p.pagos.map(function(x, i) {
            return '<div class="pl"><span>' +
                fdata(x.d) + ' · ' + brl(x.v) +
                '</span><button class="btn ghost sm del" data-dp="' +
                i + '">Apagar</button></div>';
        }).join("")
        : '<p class="fr">Nenhum pagamento lançado.</p>';
}

/* =====================================
   CONEXÃO COM SUPABASE
===================================== */

async function carregar() {
    var r = await Promise.all([
        db.from("pessoas").select("*").order("nome"),
        db.from("pagamentos").select("*").order("d"),
        db.from("ensaios").select("*").order("data"),
        db.from("presencas").select("*")
    ]);

    for (var i = 0; i < r.length; i++) {
        if (r[i].error) {
            erro("Erro ao carregar: " + r[i].error.message);
            return;
        }
    }

    erro("");

    var pg = {};
    var pr = {};

    r[1].data.forEach(function(x) {
        (pg[x.pessoa_id] = pg[x.pessoa_id] || []).push({
            id: x.id,
            d: x.d,
            v: Number(x.v)
        });
    });

    r[3].data.forEach(function(x) {
        (pr[x.ensaio_id] = pr[x.ensaio_id] || []).push(x.pessoa_id);
    });

    S.people = r[0].data.map(function(p) {
        return {
            id: p.id,
            nome: p.nome,
            cong: p.cong,
            tel: p.tel || "",
            tam: p.tam,
            st: p.st,
            ent: p.ent,
            entd: p.entd || "",
            sec: p.sec,
            pagos: pg[p.id] || []
        };
    });

    S.ens = r[2].data.map(function(e) {
        return {
            id: e.id,
            data: e.data,
            pres: pr[e.id] || []
        };
    });

    if (!S.ens.some(function(e) {
        return e.id === S.sel;
    })) {
        S.sel = S.ens.length
            ? S.ens[S.ens.length - 1].id
            : 0;
    }

    render();
}

async function agir(p) {
    var r = await p;

    if (r.error) {
        erro("Não salvou: " + r.error.message);
        return;
    }

    erro("");
    await carregar();
}

function assinar() {
    if (canal) return;

    canal = db.channel("tudo")
        .on("postgres_changes", {
            event: "*",
            schema: "public"
        }, function() {
            clearTimeout(tm);
            tm = setTimeout(carregar, 300);
        })
        .subscribe();
}

/* =====================================
   EVENTOS E AÇÕES DO SITE
===================================== */

document.addEventListener("click", async function(ev) {
    var t = ev.target;

    if (t.closest && t.closest("[data-close]")) {
        t.closest("dialog").close();
        return;
    }

    var tab = t.closest(".tab");

    if (tab) {
        document.querySelectorAll(".tab").forEach(function(b) {
            b.classList.toggle("on", b === tab);
        });

        $("vp").hidden = tab.dataset.t !== "p";
        $("ve").hidden = tab.dataset.t !== "e";
        $("vd").hidden = tab.dataset.t !== "d";

        return;
    }

    if (t.id === "add") {
        eid = null;

        $("p_t").textContent = "Adicionar pessoa";

        ["n_nome", "n_cong", "n_tel"].forEach(function(i) {
            $(i).value = "";
        });

        $("n_tam").value = "M";
        $("n_sec").checked = false;

        $("dp").showModal();
        return;
    }

    var ed = t.closest("[data-ed]");

    if (ed) {
        var q = find(ed.dataset.ed);

        eid = q.id;

        $("p_t").textContent = "Editar pessoa";
        $("n_nome").value = q.nome;
        $("n_cong").value = q.cong;
        $("n_tel").value = q.tel;
        $("n_tam").value = q.tam;
        $("n_sec").checked = !!q.sec;

        $("dp").showModal();
        return;
    }

    if (t.id === "n_ok") {
        var n = $("n_nome").value.trim();

        if (!n) {
            $("n_nome").focus();
            return;
        }

        var d = {
            nome: n,
            cong: $("n_cong").value.trim() || "Sem congregação",
            tel: $("n_tel").value.trim(),
            tam: $("n_tam").value,
            sec: $("n_sec").checked
        };

        $("dp").close();

        if (eid) {
            await agir(db.from("pessoas").update(d).eq("id", eid));
        } else {
            await agir(db.from("pessoas").insert(d));
        }

        return;
    }

    var dl = t.closest("[data-del]");

    if (dl) {
        gid = dl.dataset.del;
        $("x_i").textContent = find(gid).nome;
        $("dx").showModal();
        return;
    }

    if (t.id === "x_ok") {
        $("dx").close();
        await agir(db.from("pessoas").delete().eq("id", gid));
        return;
    }

    var sc = t.closest("[data-sc]");

    if (sc) {
        var q3 = find(sc.dataset.sc);

        await agir(db.from("pessoas").update({
            sec: !q3.sec
        }).eq("id", q3.id));

        return;
    }

    var un = t.closest("[data-un]");

    if (un) {
        await agir(db.from("pessoas").update({
            ent: false,
            entd: null
        }).eq("id", un.dataset.un));

        return;
    }

    var dpp = t.closest("[data-dp]");

    if (dpp) {
        var po = find(gid).pagos[+dpp.dataset.dp];

        await agir(db.from("pagamentos").delete().eq("id", po.id));

        pagList();

        $("g_v").value = Math.max(0, PRECO - pago(find(gid)));

        return;
    }

    var pg = t.closest("[data-pg]");

    if (pg) {
        gid = pg.dataset.pg;

        var p = find(gid);

        pagList();

        $("g_v").value = Math.max(0, PRECO - pago(p));
        $("g_d").value = hoje();

        $("dg").showModal();
        return;
    }

    if (t.id === "g_ok") {
        var v = parseFloat($("g_v").value);

        if (!(v > 0)) {
            $("g_v").focus();
            return;
        }

        $("dg").close();

        await agir(db.from("pagamentos").insert({
            pessoa_id: gid,
            d: $("g_d").value || hoje(),
            v: v
        }));

        return;
    }

    if (t.id === "newr") {
        $("r_d").value = hoje();
        $("dr").showModal();
        return;
    }

    if (t.id === "r_ok") {
        var dt = $("r_d").value;

        if (!dt) return;

        $("dr").close();

        var rr = await db.from("ensaios")
            .insert({ data: dt })
            .select()
            .single();

        if (rr.error) {
            erro("Não salvou: " + rr.error.message);
        } else {
            S.sel = rr.data.id;
        }

        await carregar();
        return;
    }

    var ch = t.closest("[data-e]");

    if (ch) {
        S.sel = Number(ch.dataset.e);
        rehearsals();
        return;
    }

    var pr = t.closest("[data-pr]");

    if (pr) {
        var e = S.ens.filter(function(x) {
            return x.id === S.sel;
        })[0];

        var id2 = Number(pr.dataset.pr);
        var i = e.pres.indexOf(id2);

        if (i > -1) {
            await agir(
                db.from("presencas")
                .delete()
                .eq("ensaio_id", e.id)
                .eq("pessoa_id", id2)
            );
        } else {
            await agir(
                db.from("presencas").insert({
                    ensaio_id: e.id,
                    pessoa_id: id2
                })
            );
        }

        return;
    }
});

/* =====================================
   ALTERAÇÕES NOS CAMPOS
===================================== */

document.addEventListener("change", async function(ev) {
    var t = ev.target;

    if (t.dataset.en) {
        await agir(db.from("pessoas").update({
            ent: t.checked,
            entd: t.checked ? hoje() : null
        }).eq("id", t.dataset.en));
    }

    if (t.dataset.st) {
        await agir(db.from("pessoas").update({
            st: t.value
        }).eq("id", t.dataset.st));
    }

    if (t === $("fc") || t === $("fs")) {
        rows();
    }
});

$("q").addEventListener("input", rows);

/* =====================================
   INICIALIZAÇÃO SEM LOGIN
===================================== */

if (
    SUPABASE_URL.indexOf("COLE_AQUI_A_PROJECT_URL") === 0 ||
    SUPABASE_KEY.indexOf("COLE_AQUI_A_PUBLISHABLE_KEY") === 0
) {
    erro("Falta colocar a URL e a chave do Supabase no começo do script.js.");
} else {
    db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    carregar();
    assinar();
}
