import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-about-us',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about-us.component.html',
  styleUrl: './about-us.component.css'
})
export class AboutUSComponent {

  constructor(private router: Router) { }

  // The hero component watches these query parameters and opens the popup
  openJoin() {
    this.router.navigate([], { queryParams: { join: 1 }, queryParamsHandling: 'merge' });
  }

  openContact() {
    this.router.navigate([], { queryParams: { contact: 1 }, queryParamsHandling: 'merge' });
  }
}