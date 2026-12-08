# MailMingle System Design

## Architecture Overview

MailMingle is architected as an intelligent CRM system built on Google Apps Script, leveraging Gmail's advanced services, Google Drive for file management, and external AI services for intelligent automation. The system employs a event-driven architecture with real-time synchronization capabilities.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                       │
├─────────────────────────────────────────────────────────────┤
│ CRM Dashboard    │ Pipeline Board  │ Contact Mgmt │ Mobile  │
│ Interface        │ (Kanban)        │ Interface    │ Web App │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                  Business Logic Layer                       │
├─────────────────────────────────────────────────────────────┤
│ Contact          │ Email           │ Pipeline     │ Task    │
│ Intelligence     │ Automation      │ Manager      │ Engine  │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                  Integration Layer                          │
├─────────────────────────────────────────────────────────────┤
│ Gmail Advanced   │ Google Drive    │ Calendar     │ External│
│ Service          │ API             │ Integration  │ CRM APIs│
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                              │
├─────────────────────────────────────────────────────────────┤
│ Google Sheets    │ Properties      │ Cache Layer  │ Drive   │
│ Storage          │ Service         │ (Memory)     │ Files   │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Email Intelligence Layer

#### GmailSyncManager
**Responsibilities**:
- Real-time Gmail synchronization and monitoring
- Email thread analysis and contact extraction
- Attachment processing and Drive storage
- Multi-inbox management and conflict resolution

**Key Methods**:
```javascript
class GmailSyncManager {
  syncEmailThreads(labelFilters, dateRange)
  extractContactInfo(emailThread)
  processAttachments(emailMessage, contactId)
  monitorInboxChanges(watchConfig)
  resolveConflicts(duplicateThreads)
  archiveProcessedEmails(archiveRules)
  syncMultipleInboxes(accountList)
  trackEmailEngagement(threadId, metrics)
}
```

#### EmailAnalyzer
**Responsibilities**:
- Email content analysis using NLP
- Sentiment analysis and intent detection
- Action item extraction and task generation
- Communication pattern analysis

**Key Methods**:
```javascript
class EmailAnalyzer {
  analyzeSentiment(emailContent)
  extractActionItems(emailText)
  identifyIntent(emailContent)
  classifyEmailType(emailHeaders, content)
  calculateEngagementScore(emailMetrics)
  detectUrgencyLevel(emailContent)
  extractContactDetails(emailSignature)
  identifyFollowUpNeeds(conversationFlow)
}
```

### 2. Contact Management Layer

#### ContactManager
**Responsibilities**:
- Comprehensive contact profile management
- Automatic contact enrichment and updates
- Contact relationship mapping and hierarchy
- Segmentation and tagging capabilities

**Key Methods**:
```javascript
class ContactManager {
  createContact(contactData, source)
  enrichContactProfile(contactId, dataSource)
  updateContactFromEmail(contactId, emailData)
  deduplicateContacts(mergeRules)
  segmentContacts(segmentationCriteria)
  mapContactRelationships(contactId, relationshipData)
  trackContactEngagement(contactId, engagementEvents)
  exportContactData(segmentId, format)
}
```

#### ContactIntelligence
**Responsibilities**:
- AI-powered contact scoring and insights
- Behavioral pattern analysis and prediction
- Social media integration and profile enrichment
- Communication preference learning

**Key Methods**:
```javascript
class ContactIntelligence {
  calculateContactScore(contactId, scoringModel)
  predictContactBehavior(contactId, predictionType)
  analyzeEngagementPatterns(contactId)
  enrichFromSocialMedia(contactId, platforms)
  learnCommunicationPreferences(contactId)
  identifyDecisionMakers(companyContacts)
  suggestNextActions(contactId, context)
  generateContactInsights(contactId)
}
```

### 3. Pipeline Management Layer

#### PipelineManager
**Responsibilities**:
- Sales pipeline configuration and management
- Deal tracking and stage progression
- Pipeline analytics and forecasting
- Team collaboration and assignment

**Key Methods**:
```javascript
class PipelineManager {
  createPipeline(pipelineConfig)
  addDeal(dealData, pipelineId)
  moveDeal(dealId, targetStage, reason)
  calculatePipelineMetrics(pipelineId, timeRange)
  forecastRevenue(pipelineId, confidence)
  assignDeals(dealIds, assigneeId)
  trackStageConversion(pipelineId, metrics)
  optimizePipelineStages(performanceData)
}
```

#### DealAutomation
**Responsibilities**:
- Automated deal progression based on rules
- Deal scoring and prioritization
- Automated notifications and alerts
- Integration with email automation workflows

**Key Methods**:
```javascript
class DealAutomation {
  autoProgressDeals(progressionRules)
  scoreDeal(dealId, scoringCriteria)
  triggerAutomations(dealId, eventType)
  sendDealNotifications(dealId, notificationConfig)
  escalateStagnantDeals(escalationRules)
  updateDealFromEmail(dealId, emailData)
  scheduleDealReviews(dealId, reviewSchedule)
  generateDealInsights(dealId)
}
```

### 4. Automation and Workflow Layer

#### WorkflowEngine
**Responsibilities**:
- Visual workflow builder and execution engine
- Conditional logic and branching capabilities
- Multi-channel automation (email, task, calendar)
- Performance tracking and optimization

**Key Methods**:
```javascript
class WorkflowEngine {
  createWorkflow(workflowDefinition)
  executeWorkflow(workflowId, triggerData)
  processWorkflowStep(stepId, executionContext)
  evaluateConditions(conditions, contactData)
  scheduleWorkflowActions(actionList, timing)
  pauseWorkflow(workflowId, reason)
  optimizeWorkflow(workflowId, performanceData)
  cloneWorkflow(workflowId, modifications)
}
```

#### EmailAutomation
**Responsibilities**:
- Automated email sequence creation and execution
- Template management and personalization
- A/B testing framework for automated emails
- Delivery optimization and scheduling

**Key Methods**:
```javascript
class EmailAutomation {
  createEmailSequence(sequenceConfig)
  personalizeEmailContent(templateId, contactData)
  scheduleSequenceEmails(sequenceId, contactId)
  trackSequencePerformance(sequenceId)
  abTestSequence(sequenceId, testVariations)
  optimizeDeliveryTiming(contactId, historyData)
  handleSequenceBounces(bounceData)
  generateSequenceAnalytics(sequenceId, timeRange)
}
```

### 5. Task and Activity Management

#### TaskManager
**Responsibilities**:
- Intelligent task creation from email analysis
- Task prioritization and scheduling
- Team collaboration and assignment
- Integration with calendar and reminder systems

**Key Methods**:
```javascript
class TaskManager {
  createTaskFromEmail(emailId, extractedActions)
  prioritizeTasks(taskList, priorityCriteria)
  assignTask(taskId, assigneeId, dueDate)
  scheduleTask(taskId, scheduleConfig)
  trackTaskCompletion(taskId, completionData)
  generateTaskReminders(taskId, reminderRules)
  analyzeTaskPatterns(userId, analysisType)
  integateWithCalendar(taskId, calendarConfig)
}
```

#### ActivityTracker
**Responsibilities**:
- Comprehensive activity logging and tracking
- Performance metrics calculation
- Activity-based insights and recommendations
- Integration with external productivity tools

**Key Methods**:
```javascript
class ActivityTracker {
  logActivity(userId, activityData)
  calculateProductivityMetrics(userId, timeRange)
  trackCommunicationFrequency(contactId)
  analyzeActivityPatterns(userId)
  generateActivityReport(userId, reportConfig)
  identifyBottlenecks(workflowId, activityData)
  suggestProductivityImprovements(userId)
  syncExternalActivities(integrationConfig)
}
```

## Data Schema

### Core Data Tables

#### Contacts Table
| Column | Type | Description |
|--------|------|-------------|
| contact_id | String | Unique contact identifier |
| email | String | Primary email address (encrypted) |
| first_name | String | First name |
| last_name | String | Last name |
| company | String | Company/Organization |
| job_title | String | Job title/position |
| phone | String | Phone number (encrypted) |
| linkedin_url | String | LinkedIn profile URL |
| twitter_handle | String | Twitter handle |
| address | String | Physical address |
| contact_source | String | How contact was acquired |
| tags | String | Comma-separated tags |
| custom_fields | String | JSON custom field data |
| engagement_score | Number | Calculated engagement score |
| lead_score | Number | Lead qualification score |
| lifecycle_stage | String | Current lifecycle stage |
| last_contact_date | Date | Last communication date |
| next_followup_date | Date | Scheduled follow-up date |
| assigned_to | String | Assigned team member |
| created_date | Date | Contact creation date |
| last_modified | Date | Last update timestamp |
| email_opt_in | Boolean | Email permission status |
| gdpr_consent | Boolean | GDPR consent flag |
| preferences | String | JSON communication preferences |

#### Email Threads Table
| Column | Type | Description |
|--------|------|-------------|
| thread_id | String | Gmail thread identifier |
| contact_id | String | Associated contact |
| subject | String | Email subject line |
| message_count | Number | Number of messages in thread |
| first_message_date | Date | Thread start date |
| last_message_date | Date | Most recent message |
| thread_status | String | Thread status (Active, Archived, Closed) |
| sentiment_score | Number | Overall thread sentiment |
| priority | String | Thread priority level |
| labels | String | Comma-separated Gmail labels |
| attachments_count | Number | Number of attachments |
| is_outbound | Boolean | Outbound conversation flag |
| response_time_avg | Number | Average response time (hours) |
| engagement_level | String | Engagement assessment |
| action_items | String | JSON extracted action items |
| summary | String | AI-generated thread summary |
| next_action | String | Suggested next action |
| metadata | String | JSON thread metadata |

#### Deals Table
| Column | Type | Description |
|--------|------|-------------|
| deal_id | String | Unique deal identifier |
| deal_name | String | Deal/opportunity name |
| contact_id | String | Primary contact |
| company_id | String | Associated company |
| pipeline_id | String | Associated pipeline |
| stage | String | Current pipeline stage |
| value | Number | Deal value/amount |
| currency | String | Deal currency |
| probability | Number | Close probability (0-100) |
| expected_close_date | Date | Projected close date |
| actual_close_date | Date | Actual close date |
| deal_source | String | Lead source/origin |
| assigned_to | String | Deal owner |
| created_date | Date | Deal creation date |
| last_activity_date | Date | Last activity timestamp |
| stage_history | String | JSON stage progression history |
| notes | String | Deal notes and comments |
| competitors | String | Identified competitors |
| products | String | JSON product/service details |
| tags | String | Deal tags |
| custom_fields | String | JSON custom deal data |
| won_lost_reason | String | Close reason |
| referral_source | String | Referral information |

#### Workflows Table
| Column | Type | Description |
|--------|------|-------------|
| workflow_id | String | Unique workflow identifier |
| workflow_name | String | Workflow display name |
| description | String | Workflow description |
| trigger_type | String | Trigger event type |
| trigger_conditions | String | JSON trigger conditions |
| workflow_steps | String | JSON workflow definition |
| status | String | Workflow status (Active, Paused, Draft) |
| created_by | String | Creator user ID |
| created_date | Date | Creation timestamp |
| last_modified | Date | Last update timestamp |
| execution_count | Number | Total executions |
| success_rate | Number | Success rate percentage |
| avg_completion_time | Number | Average completion time |
| tags | String | Workflow tags |
| shared_with | String | JSON sharing permissions |
| version | Number | Workflow version number |

#### Tasks Table
| Column | Type | Description |
|--------|------|-------------|
| task_id | String | Unique task identifier |
| title | String | Task title |
| description | String | Task description |
| task_type | String | Task type/category |
| priority | String | Priority level (Low, Medium, High, Critical) |
| status | String | Task status (Open, In Progress, Completed, Cancelled) |
| assigned_to | String | Assignee user ID |
| created_by | String | Creator user ID |
| contact_id | String | Associated contact |
| deal_id | String | Associated deal |
| due_date | Date | Task due date |
| completed_date | Date | Completion timestamp |
| estimated_duration | Number | Estimated duration (minutes) |
| actual_duration | Number | Actual duration (minutes) |
| reminder_date | Date | Reminder timestamp |
| tags | String | Task tags |
| subtasks | String | JSON subtask list |
| attachments | String | JSON attachment references |
| notes | String | Task notes |
| recurring_config | String | JSON recurring task config |

## Integration Architecture

### Gmail Integration Framework
```javascript
class GmailIntegrationService {
  constructor() {
    this.service = Gmail;
    this.rateLimiter = new RateLimiter({
      maxRequests: 1000000, // Daily quota
      timeWindow: 86400000  // 24 hours
    });
  }
  
  async syncThreadsByLabel(labelName, lastSyncDate) {
    const query = `label:${labelName} after:${this.formatDate(lastSyncDate)}`;
    const threads = await this.searchThreads(query);
    
    const syncResults = [];
    for (const thread of threads) {
      try {
        const syncResult = await this.processThread(thread);
        syncResults.push(syncResult);
        
        // Rate limiting
        await this.rateLimiter.waitForSlot();
      } catch (error) {
        Logger.log(`Thread sync error: ${error.message}`);
        syncResults.push({ threadId: thread.getId(), error: error.message });
      }
    }
    
    return syncResults;
  }
  
  async processThread(thread) {
    const messages = thread.getMessages();
    const threadData = {
      threadId: thread.getId(),
      subject: thread.getFirstMessageSubject(),
      messageCount: messages.length,
      participants: this.extractParticipants(messages),
      attachments: this.processAttachments(messages),
      sentiment: await this.analyzeSentiment(messages),
      actionItems: await this.extractActionItems(messages)
    };
    
    // Create or update contact profiles
    for (const participant of threadData.participants) {
      if (participant.email !== Session.getActiveUser().getEmail()) {
        await ContactManager.createOrUpdateFromEmail(participant);
      }
    }
    
    return threadData;
  }
}
```

### External CRM Integration
```javascript
class CRMIntegrationAdapter {
  constructor(crmType, credentials) {
    this.crmType = crmType;
    this.credentials = credentials;
    this.syncQueue = new Queue();
  }
  
  async syncContact(contactData, syncDirection = 'bidirectional') {
    const syncOperation = {
      contactId: contactData.contact_id,
      syncDirection,
      timestamp: new Date(),
      status: 'pending'
    };
    
    try {
      switch (syncDirection) {
        case 'to_crm':
          await this.pushContactToCRM(contactData);
          break;
        case 'from_crm':
          const crmData = await this.pullContactFromCRM(contactData.email);
          await ContactManager.updateFromCRM(contactData.contact_id, crmData);
          break;
        case 'bidirectional':
          await Promise.all([
            this.pushContactToCRM(contactData),
            this.pullAndUpdateContact(contactData)
          ]);
          break;
      }
      
      syncOperation.status = 'completed';
    } catch (error) {
      syncOperation.status = 'failed';
      syncOperation.error = error.message;
      this.scheduleRetry(syncOperation);
    }
    
    this.logSyncOperation(syncOperation);
    return syncOperation;
  }
  
  async pushContactToCRM(contactData) {
    const crmPayload = this.mapToGRMFormat(contactData);
    
    return await UrlFetchApp.fetch(this.getCRMEndpoint('contacts'), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.credentials.accessToken}`,
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(crmPayload)
    });
  }
}
```

## AI and Machine Learning Components

### Contact Intelligence Engine
```javascript
class ContactIntelligenceService {
  constructor() {
    this.nlpService = new NaturalLanguageProcessor();
    this.scoringModel = new ContactScoringModel();
  }
  
  async analyzeContactEngagement(contactId) {
    const contact = await ContactManager.get(contactId);
    const emailHistory = await EmailThreadManager.getByContact(contactId);
    const activityData = await ActivityTracker.getContactActivities(contactId);
    
    const engagementMetrics = {
      emailResponseRate: this.calculateResponseRate(emailHistory),
      averageResponseTime: this.calculateAverageResponseTime(emailHistory),
      engagementTrend: this.analyzeEngagementTrend(activityData),
      communicationFrequency: this.calculateFrequency(activityData),
      sentimentTrend: this.analyzeSentimentTrend(emailHistory),
      interactionDepth: this.assessInteractionDepth(emailHistory)
    };
    
    const engagementScore = await this.scoringModel.calculateEngagement(
      engagementMetrics, 
      contact
    );
    
    return {
      score: engagementScore,
      metrics: engagementMetrics,
      insights: await this.generateInsights(contactId, engagementMetrics),
      recommendations: await this.generateRecommendations(contactId, engagementScore)
    };
  }
  
  async predictNextBestAction(contactId, context) {
    const contact = await ContactManager.get(contactId);
    const recentActivity = await ActivityTracker.getRecent(contactId, 30);
    const dealContext = await DealManager.getActiveDeals(contactId);
    
    const features = {
      daysSinceLastContact: this.calculateDaysSince(contact.last_contact_date),
      engagementScore: contact.engagement_score,
      leadScore: contact.lead_score,
      lifecycleStage: contact.lifecycle_stage,
      communicationPreferences: JSON.parse(contact.preferences || '{}'),
      dealStages: dealContext.map(deal => deal.stage),
      recentEngagement: recentActivity.length,
      seasonality: this.getSeasonalityFactor(),
      industryTrends: await this.getIndustryTrends(contact.company)
    };
    
    const prediction = await this.actionPredictionModel.predict(features);
    
    return {
      recommendedAction: prediction.action,
      confidence: prediction.confidence,
      reasoning: prediction.reasoning,
      timing: prediction.optimalTiming,
      alternativeActions: prediction.alternatives
    };
  }
}
```

### Workflow Optimization Engine
```javascript
class WorkflowOptimizationService {
  async optimizeWorkflow(workflowId, performanceData) {
    const workflow = await WorkflowEngine.get(workflowId);
    const executionHistory = await this.getExecutionHistory(workflowId);
    const benchmarkData = await this.getBenchmarkData(workflow.workflow_type);
    
    const optimizations = [];
    
    // Analyze step performance
    for (const step of workflow.steps) {
      const stepPerformance = this.analyzeStepPerformance(step.id, executionHistory);
      if (stepPerformance.conversionRate < benchmarkData.averageConversion) {
        optimizations.push({
          type: 'step_optimization',
          stepId: step.id,
          issue: 'low_conversion',
          recommendation: await this.generateStepRecommendation(step, stepPerformance)
        });
      }
    }
    
    // Analyze timing optimization
    const timingAnalysis = this.analyzeOptimalTiming(executionHistory);
    if (timingAnalysis.improvementPotential > 0.1) {
      optimizations.push({
        type: 'timing_optimization',
        currentTiming: workflow.timing,
        recommendedTiming: timingAnalysis.optimalTiming,
        expectedImprovement: timingAnalysis.improvementPotential
      });
    }
    
    // Analyze personalization opportunities
    const personalizationAnalysis = await this.analyzePersonalizationOpportunities(
      workflowId,
      executionHistory
    );
    
    return {
      workflowId,
      currentPerformance: performanceData,
      optimizations,
      expectedImpact: this.calculateExpectedImpact(optimizations),
      implementationPriority: this.prioritizeOptimizations(optimizations)
    };
  }
}
```

## Security and Privacy Architecture

### Data Encryption Framework
```javascript
const DataSecurityService = {
  encryptPII: (data, piiFields) => {
    const encryptedData = {...data};
    const encryptionKey = PropertiesService.getScriptProperties().getProperty('ENCRYPTION_KEY');
    
    piiFields.forEach(field => {
      if (encryptedData[field]) {
        encryptedData[field] = Utilities.base64Encode(
          Utilities.newBlob(
            CryptoJS.AES.encrypt(encryptedData[field], encryptionKey).toString()
          ).getBytes()
        );
      }
    });
    
    return encryptedData;
  },
  
  decryptPII: (encryptedData, piiFields) => {
    const decryptedData = {...encryptedData};
    const encryptionKey = PropertiesService.getScriptProperties().getProperty('ENCRYPTION_KEY');
    
    piiFields.forEach(field => {
      if (decryptedData[field]) {
        const encryptedBytes = Utilities.base64Decode(decryptedData[field]);
        const encryptedString = Utilities.newBlob(encryptedBytes).getDataAsString();
        decryptedData[field] = CryptoJS.AES.decrypt(encryptedString, encryptionKey).toString(CryptoJS.enc.Utf8);
      }
    });
    
    return decryptedData;
  },
  
  hashEmail: (email) => {
    return Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      email.toLowerCase(),
      Utilities.Charset.UTF_8
    ).map(byte => (byte + 256).toString(16).slice(-2)).join('');
  }
};
```

### Compliance Management System
```javascript
class ComplianceManager {
  async handleDataSubjectRequest(requestType, contactEmail) {
    const hashedEmail = DataSecurityService.hashEmail(contactEmail);
    const contact = await ContactManager.getByEmailHash(hashedEmail);
    
    if (!contact) {
      throw new Error('Contact not found');
    }
    
    const auditLog = {
      requestType,
      contactId: contact.contact_id,
      requestTimestamp: new Date(),
      requestorIP: this.getRequestorIP(),
      status: 'processing'
    };
    
    try {
      let response;
      switch (requestType) {
        case 'DATA_EXPORT':
          response = await this.exportContactData(contact.contact_id);
          break;
        case 'DATA_DELETION':
          response = await this.deleteContactData(contact.contact_id);
          break;
        case 'DATA_RECTIFICATION':
          response = await this.rectifyContactData(contact.contact_id, requestData);
          break;
        case 'PROCESSING_RESTRICTION':
          response = await this.restrictProcessing(contact.contact_id);
          break;
      }
      
      auditLog.status = 'completed';
      auditLog.response = response;
    } catch (error) {
      auditLog.status = 'failed';
      auditLog.error = error.message;
      throw error;
    } finally {
      await this.logComplianceRequest(auditLog);
    }
    
    return auditLog;
  }
  
  async anonymizeExpiredData(retentionPeriod) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionPeriod);
    
    const expiredContacts = await ContactManager.getInactive(cutoffDate);
    const anonymizationResults = [];
    
    for (const contact of expiredContacts) {
      try {
        const result = await this.anonymizeContact(contact.contact_id);
        anonymizationResults.push(result);
      } catch (error) {
        Logger.log(`Anonymization failed for contact ${contact.contact_id}: ${error.message}`);
        anonymizationResults.push({
          contactId: contact.contact_id,
          status: 'failed',
          error: error.message
        });
      }
    }
    
    return anonymizationResults;
  }
}
```

## Performance and Scalability

### Caching and Performance Optimization
```javascript
const CacheOptimizationService = {
  contactCache: new Map(),
  dealCache: new Map(),
  workflowCache: new Map(),
  
  getContact: async (contactId) => {
    const cacheKey = `contact_${contactId}`;
    let cached = CacheOptimizationService.contactCache.get(cacheKey);
    
    if (cached && !CacheOptimizationService.isExpired(cached)) {
      return cached.data;
    }
    
    const contact = await ContactManager.getFromDatabase(contactId);
    CacheOptimizationService.contactCache.set(cacheKey, {
      data: contact,
      timestamp: new Date(),
      ttl: 300000 // 5 minutes
    });
    
    return contact;
  },
  
  invalidateContactCache: (contactId) => {
    const cacheKey = `contact_${contactId}`;
    CacheOptimizationService.contactCache.delete(cacheKey);
    
    // Invalidate related caches
    CacheOptimizationService.dealCache.forEach((value, key) => {
      if (value.data.contact_id === contactId) {
        CacheOptimizationService.dealCache.delete(key);
      }
    });
  },
  
  preloadFrequentData: async () => {
    // Preload frequently accessed contacts
    const frequentContacts = await ContactManager.getFrequentlyAccessed();
    for (const contact of frequentContacts) {
      await CacheOptimizationService.getContact(contact.contact_id);
    }
    
    // Preload active deals
    const activeDeals = await DealManager.getActive();
    for (const deal of activeDeals) {
      await CacheOptimizationService.getDeal(deal.deal_id);
    }
  }
};
```

This comprehensive design provides a robust foundation for an intelligent CRM system that effectively manages email communications, automates workflows, and provides actionable insights for sales and relationship management.