import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ChallengeTemplate } from '../models/challenge.model';

@Injectable({
  providedIn: 'root',
})
export class ChallengeApiService {
  private cache: ChallengeTemplate[] | null = null;

  constructor(private http: HttpClient) {}

  async getChallenges(): Promise<ChallengeTemplate[]> {
    if (this.cache) {
      return [...this.cache];
    }

    const request = this.http.get<ChallengeTemplate[]>('/assets/data/challenges.json');
    const data = await firstValueFrom(request);
    this.cache = Array.isArray(data) ? data : [];
    return [...this.cache];
  }
}
