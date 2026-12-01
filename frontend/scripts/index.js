
// C - POST: cadastra uma movimentação.
async function criar() {
    const id = Number(document.getElementById('id').value)
    const produto = document.getElementById('produto').value
    const tipomovi = document.getElementById('tipomovi').value
    const quantidade = Number(document.getElementById('quantidade').value)
    const responsavel = document.getElementById('responsavel').value

    const response = await fetch('http://localhost:3004/api/v1/produto', {
        method: "POST",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify({id, produto, tipomovi, quantidade, responsavel})
    })

    const dados = await response.json()
    const resultado = document.getElementById('resultado')
    resultado.innerText = response.ok
        ? `${dados.message} Estoque atual: ${dados.estoqueAtual}.`
        : dados.message

    if (response.ok) {
        await buscarTodos()
    }
}

// R - GET: recebe um array e monta os itens da lista.
async function buscarTodos() {
    const response = await fetch('http://localhost:3004/api/v1/produto')
    const data = await response.json()
    const lista = document.getElementById('listaprodutos')
    const listaEstoque = document.getElementById('listaestoque')

    lista.innerHTML = ""
    listaEstoque.innerHTML = ""

    if (data.length === 0) {
        listaEstoque.innerText = "Nenhum produto em estoque."
        lista.innerText = "Nenhuma movimentação cadastrada."
        return
    }

    const saldos = new Map()
    data.forEach(movimento => {
        saldos.set(movimento.produto.trim().toLocaleLowerCase('pt-BR'), {
            produto: movimento.produto,
            estoqueAtual: movimento.estoqueAtual
        })

        const li = document.createElement("li")
        const tipo = movimento.tipomovi === "E" ? "Entrada" : "Saída"
        li.innerText = `ID: ${movimento.id} | PRODUTO: ${movimento.produto} | MOVIMENTAÇÃO: ${tipo} | QTD. MOVIMENTADA: ${movimento.quantidade} | RESPONSÁVEL: ${movimento.responsavel}`
        lista.appendChild(li)
    })

    saldos.forEach(saldo => {
        const li = document.createElement("li")
        li.className = "stock-item"
        li.innerText = `${saldo.produto}: ${saldo.estoqueAtual} em estoque`
        listaEstoque.appendChild(li)
    })
}

// U - PUT: atualiza os dados da movimentação selecionada.
async function alterar() {
    const id = Number(document.getElementById('id').value)
    const produto = document.getElementById('produto').value
    const tipomovi = document.getElementById('tipomovi').value
    const quantidade = Number(document.getElementById('quantidade').value)
    const responsavel = document.getElementById('responsavel').value

    const response = await fetch(`http://localhost:3004/api/v1/produto/${id}`, {
        method: "PUT",
        headers: {
            "content-type": "application/json"
        },
        body: JSON.stringify({produto, tipomovi, quantidade, responsavel})
    })

    const dados = await response.json()
    document.getElementById('resultado').innerText = response.ok
        ? `${dados.message} Estoque atual: ${dados.estoqueAtual}.`
        : dados.message

    if (response.ok) {
        await buscarTodos()
    }
}

// D - DELETE: basta o ID na URL.
async function deletar() {
    const id = Number(document.getElementById('id').value)
    const response = await fetch(`http://localhost:3004/api/v1/produto/${id}`, {
        method: "DELETE"
    })

    const dados = await response.json()
    document.getElementById('resultado').innerText = dados.message

    if (response.ok) {
        await buscarTodos()
    }
}

// R - GET por ID: consulta uma movimentação e preenche os campos.
async function buscarUm() {
    const id = Number(document.getElementById('id').value)
    const response = await fetch(`http://localhost:3004/api/v1/produto/${id}`)
    const dados = await response.json()
    const resultado = document.getElementById('resultado')

    if (!response.ok) {
        resultado.innerText = dados.message
        return
    }

    document.getElementById('id').value = dados.id
    document.getElementById('produto').value = dados.produto
    document.getElementById('tipomovi').value = dados.tipomovi
    document.getElementById('quantidade').value = dados.quantidade
    document.getElementById('responsavel').value = dados.responsavel
    resultado.innerText = `Movimentação encontrada. Estoque atual: ${dados.estoqueAtual}.`
}

