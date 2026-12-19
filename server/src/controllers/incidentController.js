import * as incidents from "../services/incidentService.js";
import { getStats } from "../services/dashboardService.js";
import { detailUserRefs } from "../services/incidentUserRefs.js";

async function sendIncident(res, incident, status = 200) {
  await incident.populate(detailUserRefs);
  res.status(status).json({ success: true, data: incident });
}

export async function create(req, res) {
  const data = await incidents.createIncident(req.validated.body, req.user);
  await sendIncident(res, data, 201);
}

export async function list(req, res) {
  const { incidents: data, pagination } = await incidents.listIncidents(req.validated.query, req.user);
  res.json({ success: true, data, pagination });
}

export async function detail(req, res) {
  const data = await incidents.getIncident(req.validated.params.id);
  await sendIncident(res, data);
}

export async function assign(req, res) {
  const data = await incidents.assignIncident(req.validated.params.id, req.validated.body, req.user);
  await sendIncident(res, data);
}

export async function status(req, res) {
  const data = await incidents.changeStatus(req.validated.params.id, req.validated.body, req.user);
  await sendIncident(res, data);
}

export async function stats(req, res) {
  res.json({ success: true, data: await getStats(req.user) });
}
