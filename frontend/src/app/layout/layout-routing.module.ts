import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LandingComponent } from './landing/landing.component';
import { AuthlayoutComponent } from './authlayout/authlayout.component';
import { ArchitectureComponent } from './architecture/architecture.component';

const routes: Routes = [
  // --------------------- Sans layout ---------------------
  {
    path: '',
    component: LandingComponent
  },
  {
    path: 'architecture',
    component: ArchitectureComponent
  },

 

 
 
];


@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class LayoutRoutingModule { }
