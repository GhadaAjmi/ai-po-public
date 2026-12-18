import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProjectRoutingModule } from './project-routing.module';
import { ProductVisionComponent } from './product-vision/product-vision.component';
import { ProjectOverviewComponent } from './project-overview/project-overview.component';
import { BacklogComponent } from './backlog/backlog.component';
import { ReunionComponent } from './reunions/reunion/reunion.component';
import { DocumentsComponent } from './documents/documents.component';
import { FormsModule } from '@angular/forms';
import { ChatIAComponent } from './chat-ia/chat-ia.component';
import { MemoryComponent } from './memory/memory.component';
import { EpicsComponent } from './epics/epics.component';
import { HttpClientModule } from '@angular/common/http';
import { DiscoveryComponent } from './discovery/discovery.component';
import { RequirementsComponent } from './requirements/requirements.component';
import { BacklogBoardComponent } from './backlog-board/backlog-board.component';
import { BacklogLabComponent } from './backlog-lab/backlog-lab.component';
import { DeliveryLabComponent } from './delivery-lab/delivery-lab.component';
import { SprintDistributionComponent } from './sprint-distribution/sprint-distribution.component';
import { SprintBoardComponent } from './sprint-board/sprint-board.component';
import { MonitoringLabComponent } from './monitoring-lab/monitoring-lab.component';
import { ProjectDetailComponent } from './project-detail/project-detail.component';
import { PipelineComponent } from './pipeline/pipeline.component';
import { DiscoveryOverviewComponent } from './discovery-overview/discovery-overview.component';
import { ReunionDetailsComponent } from './reunions/reunion-details/reunion-details.component';


@NgModule({
  declarations: [
    ProductVisionComponent,
    ProjectOverviewComponent,
    ProjectDetailComponent,
    BacklogComponent,
    ReunionComponent,
    ChatIAComponent,
    DocumentsComponent,
    MemoryComponent,
    EpicsComponent, 
    DiscoveryComponent,
    RequirementsComponent,
    BacklogLabComponent,
    BacklogBoardComponent,
    DeliveryLabComponent,
    SprintBoardComponent,
    SprintDistributionComponent,
    MonitoringLabComponent,
    PipelineComponent,
    DiscoveryOverviewComponent,
    ReunionDetailsComponent
    

  ],
  imports: [
    CommonModule,
    FormsModule,
    ProjectRoutingModule,
    HttpClientModule, 

  ],

})
export class ProjectModule { }
