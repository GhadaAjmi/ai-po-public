import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProjectService } from '../../services/project.service';
import { Project } from '../../models/project.model';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {



  @Input() activeSection: string = 'project-dashboard';
  @Input() selectedProject: Project | null = null;

constructor(
  private route: ActivatedRoute,
  private projectService: ProjectService
) {}
  @Output() sectionChange = new EventEmitter<string>();
  @Output() logoutEvent = new EventEmitter<void>();
  @Output() backToProjectsEvent = new EventEmitter<void>();

  navigate(section: string): void {
    this.activeSection = section;
    this.sectionChange.emit(section);
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.projectService.getProject(id).subscribe({
      next: project => this.selectedProject = project
    });
  }
  backToProjects(): void {
    this.backToProjectsEvent.emit();
  }

 
}