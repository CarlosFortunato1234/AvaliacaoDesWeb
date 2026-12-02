import express from "express"
import cors from "cors"
import db from "./repository/index.js"

const app = express()
let proximoIdMovimentacao = 1

app.use(express.json())
app.use(cors())

function calcularEstoque(produtoId, movimentacoes = db.movimentacoes) {
  return movimentacoes.reduce((saldo, movimento) => {
    if (movimento.produtoId !== produtoId) {
      return saldo
    }

    return saldo + (movimento.tipomovi === "E"
      ? movimento.quantidade
      : -movimento.quantidade)
  }, 0)
}

function historicoMantemSaldoValido(produtoId, movimentacoes) {
  let saldo = 0

  for (const movimento of movimentacoes) {
    if (movimento.produtoId !== produtoId) {
      continue
    }

    saldo += movimento.tipomovi === "E"
      ? movimento.quantidade
      : -movimento.quantidade

    if (saldo < 0) {
      return false
    }
  }

  return true
}

function validarCamposMovimentacao({ tipomovi, quantidade, responsavel }) {
  const tipo = String(tipomovi || "").trim().toUpperCase()
  const quantidadeInformada = quantidade !== undefined &&
    quantidade !== null &&
    String(quantidade).trim() !== ""
  const quantidadeNumerica = Number(quantidade)

  if (
    !["E", "S"].includes(tipo) ||
    !quantidadeInformada ||
    !Number.isFinite(quantidadeNumerica) ||
    quantidadeNumerica <= 0 ||
    typeof responsavel !== "string" ||
    !responsavel.trim()
  ) {
    return null
  }

  return {
    tipomovi: tipo,
    quantidade: quantidadeNumerica,
    responsavel: responsavel.trim()
  }
}

function criarMovimentacao(produto, campos, origem = "movimentacao") {
  const movimentacao = {
    id: proximoIdMovimentacao++,
    produtoId: produto.id,
    produto: produto.produto,
    ...campos,
    origem
  }
  db.movimentacoes.push(movimentacao)
  return movimentacao
}

function respostaMovimentacao(movimento) {
  return {
    ...movimento,
    estoqueAtual: calcularEstoque(movimento.produtoId)
  }
}

app.post("/api/v1/produto", (req, res) => {
  const id = Number(req.body?.id)
  const produto = typeof req.body?.produto === "string"
    ? req.body.produto.trim()
    : ""
  const estoqueInicialInformado = req.body?.estoqueInicial !== undefined &&
    req.body.estoqueInicial !== null &&
    String(req.body.estoqueInicial).trim() !== ""
  const estoqueInicial = Number(req.body?.estoqueInicial)
  const responsavel = typeof req.body?.responsavel === "string"
    ? req.body.responsavel.trim()
    : ""

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    !produto ||
    !estoqueInicialInformado ||
    !Number.isFinite(estoqueInicial) ||
    estoqueInicial < 0 ||
    !responsavel
  ) {
    return res.status(400).send({
      message: "Informe ID, produto, estoque inicial válido e responsável."
    })
  }

  if (db.produtos.some(item => item.id === id)) {
    return res.status(409).send({ message: "Já existe um produto com esse ID." })
  }

  const novoProduto = { id, produto }
  db.produtos.push(novoProduto)

  let movimentacaoInicial = null
  if (estoqueInicial > 0) {
    movimentacaoInicial = criarMovimentacao(novoProduto, {
      tipomovi: "E",
      quantidade: estoqueInicial,
      responsavel
    }, "estoque-inicial")
  }

  res.status(201).send({
    message: "Produto cadastrado com sucesso.",
    produto: {
      ...novoProduto,
      estoqueAtual: calcularEstoque(id)
    },
    movimentacaoInicial: movimentacaoInicial
      ? respostaMovimentacao(movimentacaoInicial)
      : null
  })
})

app.get("/api/v1/produto", (req, res) => {
  res.status(200).send(db.produtos.map(produto => ({
    ...produto,
    estoqueAtual: calcularEstoque(produto.id)
  })))
})

app.get("/api/v1/produto/:id", (req, res) => {
  const id = Number(req.params.id)
  const produto = db.produtos.find(item => item.id === id)

  if (!produto) {
    return res.status(404).send({ message: "Produto não encontrado." })
  }

  res.status(200).send({
    ...produto,
    estoqueAtual: calcularEstoque(id)
  })
})

app.post("/api/v1/movimentacao", (req, res) => {
  const produtoId = Number(req.body?.produtoId)
  const produto = db.produtos.find(item => item.id === produtoId)
  const campos = validarCamposMovimentacao(req.body || {})

  if (!Number.isInteger(produtoId) || !produto || !campos) {
    return res.status(400).send({
      message: "Selecione um produto e informe tipo E/S, quantidade positiva e responsável."
    })
  }

  const saldoAtual = calcularEstoque(produtoId)
  if (campos.tipomovi === "S" && campos.quantidade > saldoAtual) {
    return res.status(409).send({
      message: `Estoque insuficiente. Saldo atual: ${saldoAtual}.`
    })
  }

  const movimentacao = criarMovimentacao(produto, campos)
  res.status(201).send({
    message: `Saldo atualizado. Novo saldo: ${calcularEstoque(produtoId)}.`,
    movimentacao: respostaMovimentacao(movimentacao),
    estoqueAtual: calcularEstoque(produtoId)
  })
})

app.get("/api/v1/movimentacao", (req, res) => {
  res.status(200).send(db.movimentacoes.map(respostaMovimentacao))
})

app.get("/api/v1/movimentacao/:id", (req, res) => {
  const id = Number(req.params.id)
  const movimento = db.movimentacoes.find(item => item.id === id)

  if (!movimento) {
    return res.status(404).send({ message: "Movimentação não encontrada." })
  }

  res.status(200).send(respostaMovimentacao(movimento))
})

app.put("/api/v1/movimentacao/:id", (req, res) => {
  const id = Number(req.params.id)
  const index = db.movimentacoes.findIndex(item => item.id === id)

  if (index === -1) {
    return res.status(404).send({ message: "Movimentação não encontrada." })
  }

  const produtoId = Number(req.body?.produtoId)
  const produto = db.produtos.find(item => item.id === produtoId)
  const campos = validarCamposMovimentacao(req.body || {})

  if (!Number.isInteger(produtoId) || !produto || !campos) {
    return res.status(400).send({
      message: "Selecione um produto e informe tipo E/S, quantidade positiva e responsável."
    })
  }

  const movimentoAtualizado = {
    ...db.movimentacoes[index],
    produtoId,
    produto: produto.produto,
    ...campos
  }
  const historicoAtualizado = db.movimentacoes.map((movimento, movimentoIndex) =>
    movimentoIndex === index ? movimentoAtualizado : movimento
  )
  const produtoIdsAfetados = new Set([
    db.movimentacoes[index].produtoId,
    produtoId
  ])

  if ([...produtoIdsAfetados].some(afetadoId =>
    !historicoMantemSaldoValido(afetadoId, historicoAtualizado)
  )) {
    return res.status(409).send({
      message: "A alteração deixaria uma saída sem saldo suficiente no histórico."
    })
  }

  db.movimentacoes[index] = movimentoAtualizado
  res.status(200).send({
    message: "Movimentação atualizada. Saldo recalculado.",
    movimentacao: respostaMovimentacao(movimentoAtualizado),
    estoqueAtual: calcularEstoque(produtoId)
  })
})

app.delete("/api/v1/movimentacao/:id", (req, res) => {
  const id = Number(req.params.id)
  const index = db.movimentacoes.findIndex(item => item.id === id)

  if (index === -1) {
    return res.status(404).send({ message: "Movimentação não encontrada." })
  }

  const produtoId = db.movimentacoes[index].produtoId
  const historicoAtualizado = db.movimentacoes.filter((_, movimentoIndex) =>
    movimentoIndex !== index
  )

  if (!historicoMantemSaldoValido(produtoId, historicoAtualizado)) {
    return res.status(409).send({
      message: "Não é possível excluir: o histórico deixaria uma saída sem saldo suficiente."
    })
  }

  db.movimentacoes.splice(index, 1)
  res.status(200).send({
    message: "Movimentação excluída. Saldo recalculado.",
    estoqueAtual: calcularEstoque(produtoId)
  })
})

app.delete("/api/v1/produto/:id", (req, res) => {
  const id = Number(req.params.id)
  const index = db.produtos.findIndex(item => item.id === id)

  if (index === -1) {
    return res.status(404).send({ message: "Produto não encontrado." })
  }

  if (db.movimentacoes.some(item => item.produtoId === id)) {
    return res.status(409).send({
      message: "Exclua as movimentações do produto antes de excluir o cadastro."
    })
  }

  db.produtos.splice(index, 1)
  res.status(200).send({ message: "Produto excluído com sucesso." })
})

app.listen(3004, () => {
  console.log("Servidor rodando em http://localhost:3004")
})
