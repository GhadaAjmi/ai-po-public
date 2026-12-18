import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { LayoutModule } from '../../layout/layout.module';
import { AdminService } from '../../services/admin.service';
import { Plan, Subscription, Organization, OrgMember, OrgMemberRole } from '../../models/admin.model';

@Component({
  selector: 'app-admin-console',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LayoutModule],
  templateUrl: './admin-console.component.html',
  styleUrl: './admin-console.component.css'
})
export class AdminConsoleComponent implements OnInit {

  tab: 'org' | 'plans' | 'members' = 'org';

  // Organisation + abonnement
  organization: Organization | null = null;
  subscription: Subscription | null = null;
  plans: Plan[] = [];
  orgNameDraft = '';
  savingOrgName = false;

  // Membres
  members: OrgMember[] = [];
  roleLabels: Record<OrgMemberRole, string> = {
    PO: 'Product Owner', SM: 'Scrum Master', DEV: 'Developer', ADMIN: 'Administrateur'
  };
  assignableRoles: OrgMemberRole[] = ['PO', 'SM', 'DEV'];

  loading = false;
  error = '';
  success = '';

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadAll();
  }

  private clearMessages(): void {
    this.error = '';
    this.success = '';
  }

  loadAll(): void {
    this.loading = true;
    this.adminService.getMyOrganization().subscribe({
      next: (orgs) => {
        this.organization = orgs[0] || null;
        this.orgNameDraft = this.organization?.name || '';
      },
      error: () => {}
    });
    this.adminService.getMySubscription().subscribe({
      next: (subs) => (this.subscription = subs[0] || null),
      error: () => {}
    });
    this.adminService.getPlans().subscribe({
      next: (plans) => (this.plans = plans),
      error: () => {}
    });
    this.adminService.getOrgMembers().subscribe({
      next: (members) => {
        this.members = members;
        this.loading = false;
      },
      error: () => (this.loading = false)
    });
  }

  // ---- Organisation ----

  saveOrgName(): void {
    if (!this.organization || !this.orgNameDraft.trim()) return;
    this.clearMessages();
    this.savingOrgName = true;

    this.adminService.updateOrganization(this.organization.id, { name: this.orgNameDraft.trim() }).subscribe({
      next: (org) => {
        this.organization = org;
        this.savingOrgName = false;
        this.success = 'Nom de l\'organisation mis à jour.';
      },
      error: (err) => {
        this.savingOrgName = false;
        this.error = err?.error?.name?.[0] || "Impossible de mettre à jour l'organisation.";
      }
    });
  }

  planName(planId: number): string {
    return this.plans.find(p => p.id === planId)?.name || `Plan #${planId}`;
  }

  changeSubscriptionPlan(planId: number): void {
    if (!this.subscription) return;
    this.clearMessages();

    this.adminService.updateSubscription(this.subscription.id, { plan: planId }).subscribe({
      next: (sub) => {
        this.subscription = sub;
        this.success = `Abonnement changé pour « ${this.planName(planId)} ».`;
      },
      error: () => (this.error = "Impossible de changer d'abonnement.")
    });
  }

  // ---- Membres ----

  changeRole(member: OrgMember, role: OrgMemberRole): void {
    this.clearMessages();
    this.adminService.updateOrgMember(member.id, { role }).subscribe({
      next: (updated) => {
        this.members = this.members.map(m => m.id === updated.id ? updated : m);
        this.success = `Rôle de ${updated.full_name} mis à jour.`;
      },
      error: (err) => (this.error = err?.error?.detail || 'Impossible de changer ce rôle.')
    });
  }

  toggleActive(member: OrgMember): void {
    this.clearMessages();
    const nextActive = !member.is_active;
    this.adminService.updateOrgMember(member.id, { is_active: nextActive }).subscribe({
      next: (updated) => {
        this.members = this.members.map(m => m.id === updated.id ? updated : m);
        this.success = nextActive
          ? `${updated.full_name} réactivé(e).`
          : `${updated.full_name} désactivé(e).`;
      },
      error: (err) => (this.error = err?.error?.detail || 'Impossible de modifier ce compte.')
    });
  }

  deleteMember(member: OrgMember): void {
    if (!confirm(`Supprimer définitivement le compte de ${member.full_name} ?`)) return;
    this.clearMessages();

    this.adminService.deleteOrgMember(member.id).subscribe({
      next: () => {
        this.members = this.members.filter(m => m.id !== member.id);
        this.success = 'Membre supprimé.';
      },
      error: (err) => (this.error = err?.error?.detail || 'Impossible de supprimer ce membre.')
    });
  }
}
