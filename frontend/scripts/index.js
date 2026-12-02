const api = 'http://localhost:3004/api/v1'

async function cadastrarProduto() {
    const id = Number(document.getElementById('idProduto').value)
    const produto = document.getElementById('produto').value.trim()
    const estoqueInicial = document.getElementById('estoqueInicial').value
    const responsavel = document.getElementById('responsavelInicial').value.trim()

    const response = await fetch(`${api}/produto`, {
        method: "POST",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify({id, produto, estoqueInicial, responsavel})
    })
    const dados = await response.json()
    const resultado = document.getElementById('resultado')

    resultado.innerText = response.ok
        ? `${dados.message} Saldo inicial: ${dados.produto.estoqueAtual}.`
        : dados.message

    if (response.ok) {
        await buscarTodos(String(id))
        document.getElementById('idProduto').value = ""
        document.getElementById('produto').value = ""
        document.getElementById('estoqueInicial').value = ""
        document.getElementById('responsavelInicial').value = ""
    }
}

async function atualizarSaldo() {
    const produtoId = Number(document.getElementById('produtoMovimentacao').value)
    const tipomovi = document.getElementById('tipomovi').value
    const quantidade = document.getElementById('quantidade').value
    const responsavel = document.getElementById('responsavel').value.trim()

    const response = await fetch(`${api}/movimentacao`, {
        method: "POST",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify({produtoId, tipomovi, quantidade, responsavel})
    })
    const dados = await response.json()
    const resultado = document.getElementById('resultado')

    resultado.innerText = dados.message

    if (response.ok) {
        document.getElementById('idMovimentacao').value = dados.movimentacao.id
        document.getElementById('quantidade').value = ""
        await buscarTodos(String(produtoId))
    }
}

async function buscarTodos(produtoSelecionado = "") {
    const resultado = document.getElementById('resultado')

    try {
        const [respostaProdutos, respostaMovimentacoes] = await Promise.all([
            fetch(`${api}/produto`),
            fetch(`${api}/movimentacao`)
        ])

        if (!respostaProdutos.ok || !respostaMovimentacoes.ok) {
            resultado.innerText = "Não foi possível carregar produtos e movimentações."
            return
        }

        const produtos = await respostaProdutos.json()
        const movimentacoes = await respostaMovimentacoes.json()
        const listaEstoque = document.getElementById('listaestoque')
        const listaMovimentacoes = document.getElementById('listaMovimentacoes')
        const seletorProduto = document.getElementById('produtoMovimentacao')
        const produtoSelecionadoAntes = produtoSelecionado || seletorProduto.value

        listaEstoque.innerHTML = ""
        listaMovimentacoes.innerHTML = ""
        seletorProduto.innerHTML = ""

        const opcaoInicial = document.createElement("option")
        opcaoInicial.value = ""
        opcaoInicial.disabled = true
        opcaoInicial.selected = !produtoSelecionadoAntes
        opcaoInicial.textContent = "Selecione um produto"
        seletorProduto.appendChild(opcaoInicial)

        produtos.forEach(produto => {
            const option = document.createElement("option")
            option.value = produto.id
            option.textContent = `${produto.id} - ${produto.produto}`
            seletorProduto.appendChild(option)

            const linha = document.createElement("tr")
            const idCell = document.createElement("td")
            idCell.textContent = produto.id
            const produtoCell = document.createElement("td")
            produtoCell.textContent = produto.produto
            const saldoCell = document.createElement("td")
            saldoCell.textContent = `${produto.estoqueAtual} em estoque`
            const acoesCell = document.createElement("td")

            const botaoExcluir = document.createElement("button")
            botaoExcluir.type = "button"
            botaoExcluir.className = "danger product-delete"
            botaoExcluir.textContent = "Excluir produto"
            botaoExcluir.addEventListener("click", () =>
                excluirProduto(produto.id, produto.produto)
            )

            acoesCell.appendChild(botaoExcluir)
            linha.append(idCell, produtoCell, saldoCell, acoesCell)
            listaEstoque.appendChild(linha)
        })

        if (produtoSelecionadoAntes && produtos.some(produto => String(produto.id) === produtoSelecionadoAntes)) {
            seletorProduto.value = produtoSelecionadoAntes
        }

        if (produtos.length === 0) {
            const linhaVazia = document.createElement("tr")
            const mensagemVazia = document.createElement("td")
            mensagemVazia.className = "empty-state"
            mensagemVazia.colSpan = 4
            mensagemVazia.textContent = "Nenhum produto cadastrado."
            linhaVazia.appendChild(mensagemVazia)
            listaEstoque.appendChild(linhaVazia)
        }

        movimentacoes.forEach(movimento => {
            const li = document.createElement("li")
            const tipo = movimento.tipomovi === "E" ? "Entrada" : "Saída"
            const origem = movimento.origem === "estoque-inicial" ? " (Estoque inicial)" : ""
            li.textContent = `ID ${movimento.id} | ${movimento.produto} | ${tipo}: ${movimento.quantidade} | Responsável: ${movimento.responsavel}${origem}`
            listaMovimentacoes.appendChild(li)
        })

        if (movimentacoes.length === 0) {
            listaMovimentacoes.textContent = "Nenhuma movimentação cadastrada."
        }
    } catch (error) {
        const detalhe = error instanceof Error ? error.message : String(error)
        resultado.innerText = `Falha ao carregar os dados: ${detalhe}`
    }
}

async function excluirProduto(id, nome) {
    if (!window.confirm(`Excluir o produto "${nome}"? O histórico será preservado; produtos com movimentações não podem ser excluídos.`)) {
        return
    }

    const response = await fetch(`${api}/produto/${id}`, {
        method: "DELETE"
    })
    const dados = await response.json()
    document.getElementById('resultado').innerText = dados.message

    if (response.ok) {
        await buscarTodos()
    }
}

async function buscarMovimentacao() {
    const id = Number(document.getElementById('idMovimentacao').value)
    const response = await fetch(`${api}/movimentacao/${id}`)
    const dados = await response.json()
    const resultado = document.getElementById('resultado')

    if (!response.ok) {
        resultado.innerText = dados.message
        return
    }

    document.getElementById('produtoMovimentacao').value = dados.produtoId
    document.getElementById('tipomovi').value = dados.tipomovi
    document.getElementById('quantidade').value = dados.quantidade
    document.getElementById('responsavel').value = dados.responsavel
    resultado.innerText = `Movimentação encontrada. Saldo atual: ${dados.estoqueAtual}.`
}

async function alterar() {
    const id = Number(document.getElementById('idMovimentacao').value)
    const produtoId = Number(document.getElementById('produtoMovimentacao').value)
    const tipomovi = document.getElementById('tipomovi').value
    const quantidade = document.getElementById('quantidade').value
    const responsavel = document.getElementById('responsavel').value.trim()

    const response = await fetch(`${api}/movimentacao/${id}`, {
        method: "PUT",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify({produtoId, tipomovi, quantidade, responsavel})
    })
    const dados = await response.json()
    document.getElementById('resultado').innerText = response.ok
        ? `${dados.message} Saldo atual: ${dados.estoqueAtual}.`
        : dados.message

    if (response.ok) {
        await buscarTodos(String(produtoId))
    }
}

async function deletar() {
    const id = Number(document.getElementById('idMovimentacao').value)
    const response = await fetch(`${api}/movimentacao/${id}`, {
        method: "DELETE"
    })
    const dados = await response.json()
    document.getElementById('resultado').innerText = dados.message

    if (response.ok) {
        document.getElementById('idMovimentacao').value = ""
        await buscarTodos()
    }
}

buscarTodos()
