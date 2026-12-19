import * as incidents from "../services/incidentService.js";
import { getStats } from "../services/dashboardService.js";

async function sendWithActivityActors(res, incident) {
  await incident.populate("activityHistory.actor", "_id name");
  res.json({ success: true, data: incident });
}

export async function create(req, res) {
  const data = await incidents.createIncident(req.validated.body, req.user);
  res.status(201).json({ success: true, data });
}

export async function list(req, res) {
  const { incidents: data, pagination } = await incidents.listIncidents(req.validated.query, req.user);
  res.json({ success: true, data, pagination });
}

export async function detail(req, res) {
  const data = await incidents.getIncident(req.validated.params.id);
  await sendWithActivityActors(res, data);
}

export async function assign(req, res) {
  const data = await incidents.assignIncident(req.validated.params.id, req.validated.body, req.user);
  await sendWithActivityActors(res, data);
}

export async function status(req, res) {
  const data = await incidents.changeStatus(req.validated.params.id, req.validated.body, req.user);
  await sendWithActivityActors(res, data);
}

export async function stats(req, res) {
  res.json({ success: true, data: await getStats(req.user) });
}
