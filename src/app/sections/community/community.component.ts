import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-community',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './community.component.html',
  styleUrls: ['./community.component.css']
})
export class CommunityComponent implements OnInit {
  constructor(private router: Router) { }

  ngOnInit() { window.scrollTo(0, 0); }

  stars = [1, 2, 3, 4, 5];

  // Your existing testimonial videos. Add more by copying a line.
  videos = [
    { label: 'Learner · Grade 10', src: 'https://pub-160d390f07564ee9a8c40e86ce875025.r2.dev/testimonial1.mp4' },
    { label: 'Learner · Grade 12', src: 'https://pub-160d390f07564ee9a8c40e86ce875025.r2.dev/testimonial4.mp4' },
  ];

  // IMPORTANT: replace these samples with real reviews from your learners and parents.
  reviews = [
    { name: 'Replace with learner name', role: 'Grade 10 learner', text: 'Replace with what the learner really said about how the classes helped them.' },
    { name: 'Replace with learner name', role: 'Grade 12 learner', text: 'Replace with a real review.' },
    { name: 'Replace with parent name', role: 'Parent', text: 'Replace with a real review from a parent.' },
  ];

  initials(name: string): string {
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }

  // Only one video plays at a time
  onPlay(e: Event) {
    const playing = e.target as HTMLVideoElement;
    document.querySelectorAll('video').forEach(v => {
      if (v !== playing && !v.paused) v.pause();
    });
  }

  goBack() { this.router.navigate(['/']); }
  startFree() { this.router.navigate(['/'], { queryParams: { join: 1 } }); }
  login() { this.router.navigate(['/'], { queryParams: { login: 1 } }); }
}