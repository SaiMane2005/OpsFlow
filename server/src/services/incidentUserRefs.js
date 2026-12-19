const userFields = "_id name";

// Keep a deleted assignee distinguishable from an empty assignment.
const keepMissingAssignee = (user, id) => user ?? (id ? { _id: id, name: null } : null);

export const assigneePopulation = { path: "assignedTo", select: userFields, transform: keepMissingAssignee };
export const summaryUserRefs = [
  assigneePopulation,
  { path: "reportedBy", select: userFields },
];
export const detailUserRefs = [
  ...summaryUserRefs,
  { path: "activityHistory.actor activityHistory.assignee", select: userFields },
  { path: "activityHistory.previousAssignee", select: userFields, transform: keepMissingAssignee },
];
