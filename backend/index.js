import express from "express";
import db from './repository/index.js'
import cors from 'cors'
const app = express();

app.use(express.json ())
app.use (cors())

function normalizarProduto(produto) {
  return produto.trim().toLocaleLowerCase("pt-BR")
}

function calcularEstoque(produto, movimentos = db) {
  return movimentos.reduce((estoque, movimento) => {
    if (normalizarProduto(movimento.produto) !== normalizarProduto(produto)) {
      return estoque
    }

    return movimento.tipomovi === "E"
      ? estoque + Number(movimento.quantidade)
      : estoque - Number(movimento.quantidade)
  }, 0)
}

function validarMovimentacao({ produto, tipomovi, quantidade, responsavel }) {
  const tipo = String(tipomovi || "").trim().toUpperCase()
  const quantidadeNumerica = Number(quantidade)

  if (
    typeof produto !== "string" ||
    !produto.trim() ||
    !["E", "S"].includes(tipo) ||
    !Number.isFinite(quantidadeNumerica) ||
    quantidadeNumerica <= 0 ||
    typeof responsavel !== "string" ||
    !responsavel.trim()
  ) {
    return null
  }

  return {
    produto: produto.trim(),
    tipomovi: tipo,
    quantidade: quantidadeNumerica,
    responsavel: responsavel.trim()
  }
}

//C
app.post("/api/v1/produto", (req, res) => {

  const id = Number(req.body?.id)
  const movimentacao = validarMovimentacao(req.body || {})

  if (!Number.isInteger(id) || id <= 0 || !movimentacao) {
    return res.status(400).send({
      message: "Informe um ID válido, produto, tipo E/S, quantidade positiva e responsável."
    })
  }

  if (db.some(movimento => movimento.id === id)) {
    return res.status(409).send({ message: "Já existe uma movimentação com esse ID." })
  }

  const estoqueAtual = calcularEstoque(movimentacao.produto)
  if (movimentacao.tipomovi === "S" && movimentacao.quantidade > estoqueAtual) {
    return res.status(409).send({
      message: `Estoque insuficiente. Saldo atual: ${estoqueAtual}.`
    })
  }

  db.push({ id, ...movimentacao })
  res.status(201).send({
    message: "Movimentação cadastrada com sucesso.",
    estoqueAtual: calcularEstoque(movimentacao.produto)
  })
})
//R
app.get("/api/v1/produto", (req, res) => {

  res.status(200).send(db.map(movimento => ({
    ...movimento,
    estoqueAtual: calcularEstoque(movimento.produto)
  })))
})

app.get("/api/v1/produto/:id", (req, res) => {

  const id = Number(req.params.id)
  const movimento = db.find(item => item.id === id)
  if (!movimento) {
    return res.status(404).send({
      message: "Movimentação não encontrada."
    })
  }
  res.status(200).send({
    ...movimento,
    estoqueAtual: calcularEstoque(movimento.produto)
  })
})
//U
app.put("/api/v1/produto/:id", (req, res) => {
  const id = Number(req.params.id)
  const movimento = db.find(item => item.id === id)

  if (!movimento) {
    return res.status(404).send({ message: "Movimentação não encontrada." })
  }

  const movimentacao = validarMovimentacao(req.body || {})
  if (!movimentacao) {
    return res.status(400).send({
      message: "Informe produto, tipo E/S, quantidade positiva e responsável."
    })
  }

  const outrasMovimentacoes = db.filter(item => item.id !== id)
  const estoqueSemMovimento = calcularEstoque(movimentacao.produto, outrasMovimentacoes)
  if (movimentacao.tipomovi === "S" && movimentacao.quantidade > estoqueSemMovimento) {
    return res.status(409).send({
      message: `Estoque insuficiente. Saldo atual: ${estoqueSemMovimento}.`
    })
  }

  Object.assign(movimento, movimentacao)
  res.status(200).send({
    message: "Movimentação atualizada com sucesso.",
    estoqueAtual: calcularEstoque(movimento.produto)
  })
})
//D
// D - Excluir um produto
app.delete("/api/v1/produto/:id", (req, res) => {
  const id = Number(req.params.id)
  const index = db.findIndex(item => item.id === id)

  if (index === -1) {
    return res.status(404).send({ message: "Produto não encontrado!" })
  }

  db.splice(index, 1)

  res.status(200).send({ message: "Produto excluído com sucesso!" })
})


app.listen(3004, () => {
  console.log ("Server rodando em http://localhost:3004")
})
 
