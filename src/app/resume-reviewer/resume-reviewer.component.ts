import { Component } from '@angular/core';
import axios from 'axios';

@Component({
  selector: 'app-resume-reviewer',
  templateUrl: './resume-reviewer.component.html'
})
export class ResumeReviewerComponent {
  selectedFile: File | null = null;
  selectedRole: string = 'General';
  review: string = '';
  loading = false;

  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0];
  }

  async uploadResume() {
    if (!this.selectedFile) return;

    const formData = new FormData();
    formData.append('resume', this.selectedFile);
    formData.append('role', this.selectedRole);

    this.loading = true;
    try {
      const res = await axios.post('http://localhost:5000/upload', formData);
      this.review = res.data.review;
    } catch (error) {
      console.error(error);
    }
    this.loading = false;
  }
}
