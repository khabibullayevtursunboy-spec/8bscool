import { StorageService, genInviteCode } from './storage';
import { Team, User } from '../types';

// Jamoa: o'quvchilar o'zlari jamoa yaratadi, kod orqali taklif qiladi.
export const teams = {
  getTeams(): Team[] { return StorageService.getTeams(); },
  getMine(userId: string): Team[] { return this.getTeams().filter(t => t.memberIds.includes(userId)); },
  getOwned(userId: string): Team[] { return this.getTeams().filter(t => t.ownerId === userId); },

  createTeam(user: User, name: string): { success: boolean; message: string; team?: Team } {
    const clean = name.trim();
    if (!clean) return { success: false, message: 'Jamoa nomini kiriting!' };
    const team: Team = {
      id: 'team_' + Date.now() + Math.random().toString(36).slice(2, 5),
      name: clean,
      ownerId: user.id,
      ownerName: user.fullName,
      memberIds: [user.id],
      inviteCode: genInviteCode(),
      createdAt: new Date().toISOString(),
    };
    StorageService.addTeam(team);
    return { success: true, message: `"${clean}" jamoasi yaratildi!`, team };
  },

  joinTeam(userId: string, code: string): { success: boolean; message: string; team?: Team } {
    const clean = code.trim().toUpperCase();
    const list = StorageService.getTeams();
    const team = list.find(t => t.inviteCode.toUpperCase() === clean);
    if (!team) return { success: false, message: 'Bunday jamoa kodi topilmadi!' };
    if (!team.memberIds.includes(userId)) team.memberIds.push(userId);
    StorageService.updateTeam(team);
    return { success: true, message: `Jamoaga qo'shildingiz: ${team.name}`, team };
  },

  leaveTeam(userId: string, teamId: string) {
    const list = StorageService.getTeams();
    const team = list.find(t => t.id === teamId);
    if (!team) return;
    team.memberIds = team.memberIds.filter(m => m !== userId);
    // egasi chiqsa, egalikni keyingi a'zoga o'tkazish; a'zo qolmasa o'chirish
    if (team.ownerId === userId) {
      if (team.memberIds.length === 0) { StorageService.removeTeam(teamId); return; }
      team.ownerId = team.memberIds[0];
    }
    StorageService.updateTeam(team);
  },

  removeTeam(teamId: string, userId: string): { success: boolean; message: string } {
    const team = StorageService.getTeams().find(t => t.id === teamId);
    if (!team) return { success: false, message: 'Jamoa topilmadi.' };
    if (team.ownerId !== userId) return { success: false, message: 'Faqat egasi o‘chira oladi.' };
    StorageService.removeTeam(teamId);
    return { success: true, message: 'Jamoa o‘chirildi.' };
  },
};
