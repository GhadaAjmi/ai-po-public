import {
  Component, Input, Output, EventEmitter,
  OnInit, HostListener, ElementRef
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { User } from '../../models/user.model';
import { ProjectMembership } from '../../models/project.model';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  @Input() visibleLogo: boolean = false;



  @Output() logoutEvent = new EventEmitter<void>();
  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private projectService: ProjectService,
    private notificationService: NotificationService
  ) {}
  profileOpen = false;
  invitationsOpen = false;
  searchQuery = '';

  pendingInvitations: ProjectMembership[] = [];
  invitationsLoading = false;
  currentProjectId: number | null = null;

  get userInitial(): string {
    return this.currentUser?.first_name?.charAt(0)?.toUpperCase() || 'U';
  }

currentUser!: User;

  ngOnInit(): void {
      const user = localStorage.getItem('user');

    if (user) {
        this.currentUser = JSON.parse(user);
    }
    this.currentProjectId = this.resolveProjectId();
    this.loadPendingInvitations();
  }

  private resolveProjectId(): number | null {
    let currentRoute: ActivatedRoute | null = this.route.root;
    while (currentRoute) {
      const id = currentRoute.snapshot.paramMap.get('id');
      if (id) return Number(id);
      currentRoute = currentRoute.firstChild;
    }
    return null;
  }

  loadPendingInvitations(): void {
    this.invitationsLoading = true;
    this.projectService.getPendingInvitations().subscribe({
      next: (invitations) => {
        this.pendingInvitations = invitations;
        this.invitationsLoading = false;
      },
      error: () => {
        this.pendingInvitations = [];
        this.invitationsLoading = false;
      }
    });
  }

  respondToInvitation(invitation: ProjectMembership, action: 'accept' | 'decline', event: Event): void {
    event.stopPropagation();
    if (!invitation.project) return;

    this.projectService.respondInvitation(invitation.project, invitation.id, action).subscribe({
      next: () => {
        this.pendingInvitations = this.pendingInvitations.filter(i => i.id !== invitation.id);
        this.notificationService.success(
          action === 'accept' ? 'Invitation acceptée.' : 'Invitation refusée.'
        );
      },
      error: () => {
        this.notificationService.error("Impossible de répondre à cette invitation.");
      }
    });
  }

  toggleInvitations(event: Event): void {
    event.stopPropagation();
    this.invitationsOpen = !this.invitationsOpen;
    this.profileOpen = false;
  }

  toggleProfile(event: Event): void {
    event.stopPropagation();
    this.profileOpen = !this.profileOpen;
    this.invitationsOpen = false;
  }

 logout(): void {
  const refresh = localStorage.getItem('refresh');

  this.authService.logout(refresh!).subscribe({
    next: () => {
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      localStorage.removeItem('user');
      this.router.navigate(['/login']);
    },
    error: () => {
      // On déconnecte quand même l'utilisateur
      localStorage.removeItem('access');
      localStorage.removeItem('refresh');
      localStorage.removeItem('user');
      this.router.navigate(['/login']);
    }
  });
}

  @HostListener('document:click')
  onDocumentClick(): void {
    this.profileOpen = false;
    this.invitationsOpen = false;
  }
}