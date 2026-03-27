export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export type IssueType = 'Bug' | 'Feature Request' | 'Improvement' | 'Documentation' | 'Other';

export interface Report {
  id: string;
  issueType: IssueType | string;
  title: string;
  description: string;
  stepsToReproduce: string;
  impact: string;
  proofOfConcept?: string;
  contactName: string;
  contactEmail: string;

  // Set by admin during triage — reporter never touches these
  severity?: Severity;
  status: 'NEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED';
  createdAt: number;
  approvedAt?: number;
  attachmentUrl: string;
}

export interface CreateReportPayload {
  issueType: IssueType | string;
  title: string;
  description: string;
  stepsToReproduce: string;
  impact: string;
  proofOfConcept?: string;
  contactName: string;
  contactEmail: string;
}
