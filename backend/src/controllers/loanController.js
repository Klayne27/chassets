import Loan from '../models/Loan.js';
import * as loanService from '../services/loanService.js';

export async function list(req, res) {
  const loans = await Loan.find().sort({ status: 1, date: -1 }); // open first
  res.json(loans);
}

export async function create(req, res) {
  res.status(201).json(await loanService.createLoan(req.body));
}

export async function update(req, res) {
  res.json(await loanService.updateLoan(req.params.id, req.body));
}

export async function remove(req, res) {
  await loanService.deleteLoan(req.params.id);
  res.json({ ok: true });
}

export async function addRepayment(req, res) {
  res.status(201).json(await loanService.addRepayment(req.params.id, req.body));
}

export async function removeRepayment(req, res) {
  res.json(await loanService.removeRepayment(req.params.id, req.params.repaymentId));
}
