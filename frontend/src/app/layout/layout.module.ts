import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LandingComponent } from './landing/landing.component';
import { AuthlayoutComponent } from './authlayout/authlayout.component';
import { NavbarComponent } from './navbar/navbar.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { LoginComponent } from './login/login.component';
import { ArchitectureComponent } from './architecture/architecture.component';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LayoutRoutingModule } from './layout-routing.module';
import { HttpClientModule } from '@angular/common/http';



@NgModule({
  declarations: [
    LandingComponent,
    AuthlayoutComponent,
    NavbarComponent,
    SidebarComponent,
    LoginComponent,
    ArchitectureComponent,
  ],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    LayoutRoutingModule, 
    HttpClientModule, 
    


  ],
  exports: [
       NavbarComponent,
       AuthlayoutComponent



  ],
})
export class LayoutModule { }
