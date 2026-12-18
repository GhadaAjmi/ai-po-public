import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ProjectOverviewComponent } from './project-overview/project-overview.component';
import { ReunionComponent } from './reunions/reunion/reunion.component';
import { DocumentsComponent } from './documents/documents.component';
import { ProductVisionComponent } from './product-vision/product-vision.component';
import { BacklogComponent } from './backlog/backlog.component';
import { ChatIAComponent } from './chat-ia/chat-ia.component';
import { AuthlayoutComponent } from '../layout/authlayout/authlayout.component';
import { MemoryComponent } from './memory/memory.component';
import { EpicsComponent } from './epics/epics.component';
import { ProjectDetailComponent } from './project-detail/project-detail.component';
import { ReunionDetailsComponent } from './reunions/reunion-details/reunion-details.component';
import { PipelineComponent } from './pipeline/pipeline.component';
import { DiscoveryComponent } from './discovery/discovery.component';
import { DiscoveryOverviewComponent } from './discovery-overview/discovery-overview.component';
import { RequirementsComponent } from './requirements/requirements.component';
import { BacklogLabComponent } from './backlog-lab/backlog-lab.component';
import { BacklogBoardComponent } from './backlog-board/backlog-board.component';
import { DeliveryLabComponent } from './delivery-lab/delivery-lab.component';
import { SprintBoardComponent } from './sprint-board/sprint-board.component';
import { SprintDistributionComponent } from './sprint-distribution/sprint-distribution.component';
import { MonitoringLabComponent } from './monitoring-lab/monitoring-lab.component';
import { MonitoringDashboardComponent } from './monitoring-dashboard/monitoring-dashboard.component';
import { DeliveryGanttComponent } from './delivery-gantt/delivery-gantt.component';
import { DeliveryUatComponent } from './delivery-uat/delivery-uat.component';


const routes: Routes = [
  {
    path: ':id',
    component: AuthlayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'details',
        pathMatch: 'full'
      },
       {
        path: 'details',
        component: ProjectDetailComponent
      },
      {
        path: 'dashboard',
        component: ProjectOverviewComponent
      },
      {
        path: 'reunions',
        component: ReunionComponent
      },
         {
        path: 'reunions/:id',
        component: ReunionDetailsComponent
      },
      {
        path: 'documents',
        component: DocumentsComponent
      },
      {
        path: 'vision',
        component: ProductVisionComponent
      },  {
        path: 'memory',
        component: MemoryComponent
      },
      {
        path: 'backlog',
        component: BacklogComponent
      }, 
       {
        path: 'epics',
        component: EpicsComponent
      },
      {
        path: 'chat',
        component: ChatIAComponent
      },
      {
        path: 'pipeline',
        component: PipelineComponent
      },
      {
        path: 'discovery-lab',
        component: DiscoveryComponent
      },
      {
        path: 'discovery-overview',
        component: DiscoveryOverviewComponent
      },
      {
        path: 'requirements-lab',
        component: RequirementsComponent
      },
      {
        path: 'backlog-lab',
        component: BacklogLabComponent
      },
      {
        path: 'backlog-board',
        component: BacklogBoardComponent
      },
      {
        path: 'delivery-lab',
        component: DeliveryLabComponent
      },
      {
        path: 'sprint-board',
        component: SprintBoardComponent
      },
      {
        path: 'sprint-distribution',
        component: SprintDistributionComponent
      },
      {
        path: 'delivery-gantt',
        component: DeliveryGanttComponent
      },
      {
        path: 'delivery-uat',
        component: DeliveryUatComponent
      },
      {
        path: 'monitoring-lab',
        component: MonitoringLabComponent
      },
      {
        path: 'monitoring-dashboard',
        component: MonitoringDashboardComponent
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProjectRoutingModule {}