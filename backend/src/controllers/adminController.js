import * as admin from '../services/adminService.js';

export const list = async (req, res) => res.json(await admin.listRequests(req.valid.query));

// The admin id always comes from the verified login, never from the request body.
export const approve = async (req, res) =>
  res.json(await admin.approve(req.valid.params.id, req.user.id, req.valid.body.notes));

export const reject = async (req, res) =>
  res.json(await admin.reject(req.valid.params.id, req.user.id, req.valid.body.notes));

export const release = async (req, res) =>
  res.json(await admin.release(req.valid.params.id, req.user.id));

export const checkout = async (req, res) =>
  res.json(await admin.checkout(req.valid.params.id, req.user.id));

export const returnItems = async (req, res) =>
  res.json(await admin.returnRequest(req.valid.params.id, req.user.id, req.valid.body.condition));

export const listReturns = async (req, res) => res.json(await admin.listReturns(req.valid.query));
export const stats = async (req, res) => res.json(await admin.getStats());
export const filters = async (req, res) => res.json(await admin.getFilterOptions());
export const report = async (req, res) => res.json(await admin.getReport(req.valid.query));
export const reportExport = async (req, res) => res.json(await admin.getExportRows(req.valid.query));