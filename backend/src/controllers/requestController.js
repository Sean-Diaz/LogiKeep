import * as requests from '../services/requestService.js';

export async function create(req, res) {
  const id = await requests.createRequest(req.user.id, req.valid.body);
  const request = await requests.getRequest(id);
  res.status(201).json(request);
}

export async function listMine(req, res) {
  res.json(await requests.listMine(req.user.id, req.valid.query));
}

export async function getById(req, res) {
  const request = await requests.getRequest(req.valid.params.id);
  requests.assertCanView(request, req.user);
  res.json(request);
}

export async function cancel(req, res) {
  const request = await requests.cancelRequest(req.valid.params.id, req.user.id);
  res.json(request);
}