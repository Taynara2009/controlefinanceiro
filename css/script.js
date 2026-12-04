document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form");
  const tituloForm = document.getElementById("titulo-form");
  const inputDesc = document.getElementById("desc");
  const inputValor = document.getElementById("valor");
  const selectTipo = document.getElementById("tipo");
  const selectCategoria = document.getElementById("categoria");
  const inputData = document.getElementById("data");
  const btnSalvar = document.getElementById("btn-salvar");
  const btnCancelar = document.getElementById("btn-cancelar");
  const elSaldo = document.getElementById("saldo");
  const elEntradas = document.getElementById("entradas");
  const elSaidas = document.getElementById("saidas");
  const inputBusca = document.getElementById("busca");
  const filtroTipo = document.getElementById("filtro-tipo");
  const filtroMes = document.getElementById("filtro-mes");
  const btnExportar = document.getElementById("exportar");
  const inputImportar = document.getElementById("importar");
  const btnLimpar = document.getElementById("limpar");
  const resumoCategorias = document.getElementById("resumo-categorias");
  const lista = document.getElementById("lista");

  const CHAVE_STORAGE = "controle_financeiro_dados_v1";
  let transacoes = JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || [];
  let idEmEdicao = null;

  const definirDataHoje = () => {
    const hoje = new Date().toISOString().split("T")[0];
    inputData.value = hoje;
  };
  definirDataHoje();

  const formatarMoeda = (valor) => {
    return Number(valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const formatarData = (dataISO) => {
    if (!dataISO) return "";
    const [ano, mes, dia] = dataISO.split("-");
    return `${dia}/${mes}/${ano}`;
  };

  const salvarDados = () => {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(transacoes));
  };

  const atualizarFiltroMeses = () => {
    const mesSelecionado = filtroMes.value;
    const mesesUnicos = new Set();
    transacoes.forEach((t) => {
      if (t.data && t.data.length >= 7) {
        mesesUnicos.add(t.data.slice(0, 7));
      }
    });
    const mesesOrdenados = Array.from(mesesUnicos).sort().reverse();
    filtroMes.innerHTML = '<option value="todos">Todos os meses</option>';
    mesesOrdenados.forEach((mesAno) => {
      const [ano, mes] = mesAno.split("-");
      const option = document.createElement("option");
      option.value = mesAno;
      option.textContent = `${mes}/${ano}`;
      filtroMes.appendChild(option);
    });
    if (mesesOrdenados.includes(mesSelecionado)) {
      filtroMes.value = mesSelecionado;
    }
  };

  const obterTransacoesFiltradas = () => {
    const termo = inputBusca.value.trim().toLowerCase();
    const tipo = filtroTipo.value;
    const mes = filtroMes.value;
    return transacoes
      .filter((t) => {
        const bateBusca =
          t.desc.toLowerCase().includes(termo) ||
          t.categoria.toLowerCase().includes(termo);
        const bateTipo = tipo === "todos" || t.tipo === tipo;
        const bateMes = mes === "todos" || t.data.startsWith(mes);
        return bateBusca && bateTipo && bateMes;
      })
      .sort((a, b) => new Date(b.data) - new Date(a.data));
  };

  const atualizarCards = (listaFiltrada) => {
    let totalEntradas = 0;
    let totalSaidas = 0;
    listaFiltrada.forEach((t) => {
      if (t.tipo === "entrada") {
        totalEntradas += t.valor;
      } else {
        totalSaidas += t.valor;
      }
    });
    const saldo = totalEntradas - totalSaidas;
    elEntradas.textContent = formatarMoeda(totalEntradas);
    elSaidas.textContent = formatarMoeda(totalSaidas);
    elSaldo.textContent = formatarMoeda(saldo);
  };

  const atualizarResumoCategorias = (listaFiltrada) => {
    resumoCategorias.innerHTML = "";
    const totaisPorCategoria = {};
    listaFiltrada.forEach((t) => {
      if (!totaisPorCategoria[t.categoria]) {
        totaisPorCategoria[t.categoria] = 0;
      }
      totaisPorCategoria[t.categoria] +=
        t.tipo === "entrada" ? t.valor : -t.valor;
    });
    Object.entries(totaisPorCategoria).forEach(([categoria, total]) => {
      const chip = document.createElement("span");
      chip.className = "chip-cat";
      const sinal = total < 0 ? "-" : "";
      chip.textContent = `${categoria}: ${sinal}${formatarMoeda(Math.abs(total))}`;
      resumoCategorias.appendChild(chip);
    });
  };

  const renderizar = () => {
    atualizarFiltroMeses();
    const filtradas = obterTransacoesFiltradas();
    atualizarCards(filtradas);
    atualizarResumoCategorias(filtradas);
    lista.innerHTML = "";
    if (filtradas.length === 0) {
      lista.innerHTML =
        '<li class="vazio">Nenhum lançamento encontrado para os filtros selecionados.</li>';
      return;
    }
    filtradas.forEach((t) => {
      const li = document.createElement("li");
      li.className = `item ${t.tipo === "despesa" ? "despesa" : ""}`;
      const sinal = t.tipo === "despesa" ? "- " : "+ ";
      li.innerHTML = `
        <div class="meta">
          <strong>${escapeHTML(t.desc)}</strong>
          <small>${escapeHTML(t.categoria)} • ${formatarData(t.data)}</small>
        </div>
        <div class="acoes">
          <span class="valor">${sinal}${formatarMoeda(t.valor)}</span>
          <button type="button" class="btn-acao-item editar" data-id="${t.id}">Editar</button>
          <button type="button" class="btn-acao-item excluir" data-id="${t.id}">Excluir</button>
        </div>
      `;
      lista.appendChild(li);
    });
  };

  const escapeHTML = (str) => {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  };

  const resetarFormulario = () => {
    idEmEdicao = null;
    form.reset();
    definirDataHoje();
    tituloForm.textContent = "Novo lançamento";
    btnSalvar.textContent = "Adicionar";
    btnCancelar.classList.add("oculto");
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const desc = inputDesc.value.trim();
    const valor = parseFloat(inputValor.value);
    const tipo = selectTipo.value;
    const categoria = selectCategoria.value;
    const data = inputData.value;
    if (!desc || isNaN(valor) || valor <= 0 || !data) return;
    if (idEmEdicao) {
      const index = transacoes.findIndex((t) => t.id === idEmEdicao);
      if (index !== -1) {
        transacoes[index] = {
          id: idEmEdicao,
          desc,
          valor,
          tipo,
          categoria,
          data,
        };
      }
    } else {
      transacoes.push({
        id: Date.now().toString(),
        desc,
        valor,
        tipo,
        categoria,
        data,
      });
    }
    salvarDados();
    resetarFormulario();
    renderizar();
  });

  btnCancelar.addEventListener("click", resetarFormulario);

  lista.addEventListener("click", (e) => {
    const id = e.target.dataset.id;
    if (!id) return;
    if (e.target.classList.contains("excluir")) {
      if (confirm("Deseja realmente excluir este lançamento?")) {
        transacoes = transacoes.filter((t) => t.id !== id);
        if (idEmEdicao === id) resetarFormulario();
        salvarDados();
        renderizar();
      }
    }
    if (e.target.classList.contains("editar")) {
      const item = transacoes.find((t) => t.id === id);
      if (!item) return;
      idEmEdicao = item.id;
      inputDesc.value = item.desc;
      inputValor.value = item.valor;
      selectTipo.value = item.tipo;
      selectCategoria.value = item.categoria;
      inputData.value = item.data;
      tituloForm.textContent = "Editando lançamento";
      btnSalvar.textContent = "Salvar alterações";
      btnCancelar.classList.remove("oculto");
      inputDesc.focus();
    }
  });

  inputBusca.addEventListener("input", renderizar);
  filtroTipo.addEventListener("change", renderizar);
  filtroMes.addEventListener("change", renderizar);

  btnExportar.addEventListener("click", () => {
    if (transacoes.length === 0) {
      alert("Não há dados para exportar.");
      return;
    }
    const blob = new Blob([JSON.stringify(transacoes, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `controle-financeiro-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  inputImportar.addEventListener("change", (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = (evento) => {
      try {
        const dadosImportados = JSON.parse(evento.target.result);
        if (!Array.isArray(dadosImportados)) {
          throw new Error("Formato inválido");
        }
        const validos = dadosImportados.filter(
          (item) =>
            item.desc &&
            typeof item.valor === "number" &&
            (item.tipo === "entrada" || item.tipo === "despesa") &&
            item.categoria &&
            item.data
        );
        if (validos.length === 0) {
          alert("Nenhum lançamento válido encontrado no arquivo.");
          return;
        }
        const comIds = validos.map((item, idx) => ({
          ...item,
          id: item.id || `${Date.now()}-${idx}`,
        }));
        transacoes = comIds;
        salvarDados();
        resetarFormulario();
        renderizar();
        alert(`${comIds.length} lançamento(s) importado(s) com sucesso!`);
      } catch (erro) {
        alert("Erro ao ler o arquivo JSON. Verifique se o arquivo é válido.");
      } finally {
        inputImportar.value = "";
      }
    };
    leitor.readAsText(arquivo);
  });

  btnLimpar.addEventListener("click", () => {
    if (transacoes.length === 0) return;
    if (
      confirm(
        "Tem certeza que deseja apagar TODOS os lançamentos? Esta ação não pode ser desfeita."
      )
    ) {
      transacoes = [];
      salvarDados();
      resetarFormulario();
      renderizar();
    }
  });

  renderizar();
});
