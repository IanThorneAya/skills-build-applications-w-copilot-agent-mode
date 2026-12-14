import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function requireObjectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !Types.ObjectId.isValid(value)) {
    throw httpError(400, `${field} must be a valid id`);
  }
  return new Types.ObjectId(value);
}

type ActivityInput = { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown; occurredAt?: unknown };

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: ActivityInput) {
  const { userId, teamId, type, minutes, occurredAt } = input ?? {};
  if (userId === undefined || teamId === undefined || type === undefined || minutes === undefined) {
    throw httpError(400, 'userId, teamId, type, and minutes are required');
  }
  const user = requireObjectId(userId, 'userId');
  const team = requireObjectId(teamId, 'teamId');
  if (typeof type !== 'string' || type.trim() === '') throw httpError(400, 'type must be a non-empty string');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) throw httpError(400, 'minutes must be a positive number');
  const when = occurredAt === undefined ? new Date() : new Date(String(occurredAt));
  if (Number.isNaN(when.getTime())) throw httpError(400, 'occurredAt must be a valid date');

  const [userExists, teamExists] = await Promise.all([User.exists({ _id: user }), Team.exists({ _id: team })]);
  if (!userExists) throw httpError(404, 'user not found');
  if (!teamExists) throw httpError(404, 'team not found');

  const activity = await Activity.create({ user, team, type: type.trim(), minutes, points: calculatePoints(minutes), occurredAt: when });
  return activity.toObject();
}

function calculatePoints(minutes: number) {
  return Math.max(1, Math.round(minutes));
}

export async function listTeams() {
  return Team.find().lean();
}

type TeamInput = { name?: unknown; mascot?: unknown; members?: unknown };

export async function createTeam(input: TeamInput) {
  const { name, mascot, members } = input ?? {};
  if (typeof name !== 'string' || name.trim() === '') throw httpError(400, 'name is required');
  if (typeof mascot !== 'string' || mascot.trim() === '') throw httpError(400, 'mascot is required');
  if (members !== undefined && !Array.isArray(members)) throw httpError(400, 'members must be an array of user ids');

  const memberIds = (members ?? []).map((id) => requireObjectId(id, 'members'));
  if (memberIds.length > 0) {
    const existing = await User.countDocuments({ _id: { $in: memberIds } });
    if (existing !== memberIds.length) throw httpError(404, 'one or more members were not found');
  }

  const team = await Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
  if (memberIds.length > 0) await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find().lean();
  const pointsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  return teams
    .map((team) => ({ teamId: team._id.toString(), teamName: team.name, mascot: team.mascot, totalPoints: pointsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

const activityTypeToFocus: Record<string, string> = {
  run: 'endurance',
  cycle: 'endurance',
  swim: 'endurance',
  walk: 'endurance',
  strength: 'strength',
  lift: 'strength',
  yoga: 'flexibility',
  stretch: 'flexibility',
};

export async function suggestWorkouts(userEmail: string) {
  const email = decodeURIComponent(userEmail ?? '').trim().toLowerCase();
  if (email === '') throw httpError(400, 'userEmail is required');
  const user = await User.findOne({ email }).lean();
  if (!user) throw httpError(404, `no user found for ${email}`);

  const recent = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(20).lean();
  const minutesByType = new Map<string, number>();
  for (const activity of recent) minutesByType.set(activity.type, (minutesByType.get(activity.type) ?? 0) + activity.minutes);
  const dominantType = [...minutesByType.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const focus = (dominantType && activityTypeToFocus[dominantType]) ?? user.fitnessGoal;
  const reason = dominantType
    ? `Your recent activity is mostly ${dominantType}, so ${focus} workouts match your pattern`
    : `No recent activity yet, so this matches your ${focus} goal`;

  const workouts = await Workout.find().lean();
  return workouts
    .sort((a, b) => Number(b.focus === focus) - Number(a.focus === focus))
    .map((workout) => ({ ...workout, reason: workout.focus === focus ? reason : `Cross-training option outside your ${focus} focus` }));
}

export { User };
