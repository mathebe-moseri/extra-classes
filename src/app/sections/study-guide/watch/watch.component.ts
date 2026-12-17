import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-watch',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './watch.component.html',
  styleUrls: ['./watch.component.css']
})
export class WatchComponent {
  @Input() title = '';
  @Input() src = '';
  @Output() back = new EventEmitter<void>();
  @Output() next = new EventEmitter<void>();
}