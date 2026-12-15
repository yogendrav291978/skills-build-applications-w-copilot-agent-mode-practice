import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function validObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError('Invalid activity', 400);
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (!validObjectId(userId) || !validObjectId(teamId)) throw httpError('Invalid user or team ID', 400);
  if (typeof type !== 'string' || !type.trim()) throw httpError('Activity type is required', 400);
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) throw httpError('Minutes must be positive', 400);

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError('User or team not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError('Invalid team', 400);
  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim()) throw httpError('Team name is required', 400);
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError('Team mascot is required', 400);
  if (!Array.isArray(members) || members.some((member) => !validObjectId(member))) throw httpError('Invalid team members', 400);

  const memberIds = [...new Set(members as string[])];
  const users = await User.find({ _id: { $in: memberIds } });
  if (users.length !== memberIds.length) throw httpError('One or more team members were not found', 404);
  const team = await Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase() }).lean();
  if (!user) throw httpError('User not found', 404);

  const recent = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(1).lean();
  const activityFocus = recent[0]?.type;
  const goal = user.fitnessGoal?.toLowerCase();
  const focus = activityFocus === 'run' ? 'endurance' : activityFocus === 'cycle' ? 'endurance' : activityFocus === 'strength' ? 'strength' : goal;

  const matching = await Workout.find({
    ...(focus ? { focus: { $regex: `^${focus}$`, $options: 'i' } } : {}),
  }).lean();
  const suggestions = (matching.length ? matching : await Workout.find().lean()).map((workout) => ({
    ...workout,
    reason: recent[0]
      ? `Based on your recent ${recent[0].type} activity and ${focus ?? 'fitness'} goal`
      : `Matched to your ${focus ?? 'current'} fitness goal`,
  }));
  return suggestions;
}

export { User };
