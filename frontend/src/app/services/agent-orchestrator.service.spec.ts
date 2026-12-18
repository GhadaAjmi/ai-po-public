import { TestBed } from '@angular/core/testing';

import { AgentOrchestratorService } from './agent-orchestrator.service';

describe('AgentOrchestratorService', () => {
  let service: AgentOrchestratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AgentOrchestratorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
