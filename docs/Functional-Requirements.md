# Functional Requirements
## Commercial Lines Underwriting Triage System

**Version:** 1.0  
**Last Updated:** 2026-05-19

---

## Table of Contents
1. [Overview](#overview)
2. [Core Entities](#core-entities)
3. [Entity Operations](#entity-operations)
4. [State Management](#state-management)
5. [Business Rules](#business-rules)

---

## Overview

This document outlines the functional requirements for the Commercial Lines Underwriting Triage System, derived from the ontology schema. The system manages the automated triage and evaluation of commercial property insurance submissions.

---

## Core Entities

### 1. Submission Entity

**Purpose:** A formal commercial property risk application submitted by a broker for triage evaluation.

**Identity Key:** `submissionId: UUID`

**Human Reference:** `submissionId`

#### Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `submissionId` | string | Globally unique identifier for the submission |
| `submissionDate` | dateTime | Date and time when the submission was received |
| `status` | enum | Current status: UNASSIGNED, AUTO-APPROVED, REFERRAL, or REJECTED |

#### Relationships

- **Relates To:**
  - Broker (one-to-one)
  - InsuredProperty (one-to-one)
  - RiskFlag (one-to-many)

#### State Lifecycle

- **Initial State:** SubmissionUnassigned
- **Possible States:**
  - SubmissionUnassigned
  - SubmissionAutoApproved
  - SubmissionReferral
  - SubmissionRejected
- **Terminal States:**
  - SubmissionAutoApproved
  - SubmissionRejected

#### Events Emitted

- `SubmissionAutoApproved` - Triggered when submission passes all automated checks
- `SubmissionReferral` - Triggered when submission requires manual review

#### Business Invariants

1. **Uniqueness:** `submissionId` must be globally unique across the entire system
2. **Completeness:** A submission must specify exactly one Broker and one InsuredProperty

---

### 2. Broker Entity

**Purpose:** The licensed professional or agency acting as the intermediary submitting the risk.

**Identity Key:** `brokerId: UUID`

**Human Reference:** `brokerName`

#### Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `brokerId` | string | Unique identifier for the broker |
| `brokerName` | string | Full legal name of the broker or agency |
| `licenseNumber` | string | State-issued license identifier |
| `contactEmail` | string | Primary email address for communication |

#### Relationships

- **Relates To:**
  - Submission (one-to-many)

#### Business Invariants

1. **License Validation:** `licenseNumber` must be a validated, active legal identifier
2. **Email Format:** `contactEmail` must be a well-formed email address

---

### 3. InsuredProperty Entity

**Purpose:** The real estate asset and structural risk profile requiring coverage.

**Identity Key:** `propertyId: UUID`

**Human Reference:** `streetAddress`

#### Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `propertyId` | string | Unique identifier for the property |
| `streetAddress` | string | Physical street address |
| `city` | string | City name |
| `state` | string | State code |
| `zipCode` | string | Postal code |
| `constructionYear` | integer | Year the property was built |
| `totalInsurableValue` | decimal | Total value of the property for insurance purposes |
| `naicsCode` | string | North American Industry Classification System code |
| `floodZone` | string | FEMA flood zone designation |
| `hasNoKnownLossLetter` | boolean | Indicates if a no-known-loss letter is available |
| `hasWindstormMitigationReport` | boolean | Indicates if windstorm mitigation documentation exists |

#### Relationships

- **Relates To:**
  - Submission (one-to-one)

#### Business Invariants

1. **Value Validation:** `totalInsurableValue` must be a positive non-zero value
2. **Date Validation:** `constructionYear` cannot be a future date

---

### 4. RiskFlag Entity

**Purpose:** An automated exception or threshold breach detected within the property attributes.

**Identity Key:** `flagId: UUID`

**Human Reference:** `flagType`

#### Attributes

| Attribute | Type | Description |
|-----------|------|-------------|
| `flagId` | string | Unique identifier for the risk flag |
| `flagType` | enum | Type: CAPACITY_BREACH, FLOOD_HAZARD, or COMPLIANCE_GAP |
| `severity` | enum | Severity level: LOW, MEDIUM, or HIGH |
| `description` | string | Detailed description of the risk flag |
| `triggeredBy` | string | The attribute or rule that triggered this flag |
| `triggersReferral` | boolean | Whether this flag requires manual referral |
| `violatesThreshold` | boolean | Whether a threshold was violated |
| `hasMissingDocument` | boolean | Whether required documentation is missing |

#### Relationships

- **Relates To:**
  - Submission (many-to-one)

#### Business Invariants

1. **Severity-Referral Rule:** `triggersReferral` must be true if `severity` is HIGH

---

## Entity Operations

### 1. SubmittedBy Operation

**Purpose:** Maps a submission instance to its originating production broker.

**Description:** Establishes the relationship between a submission and the broker who submitted it, ensuring accountability and traceability.

#### Preconditions

1. Submission must be initialized
2. Broker must hold an active state appointment

#### Postconditions

1. Submission is tied to broker accountability files

---

### 2. ConcernsProperty Operation

**Purpose:** Binds a submission envelope to the asset requiring structural underwriting assessment.

**Description:** Links the submission to the specific property being insured, enabling risk evaluation.

#### Preconditions

1. Submission must exist
2. Property physical geographic data must be validated

#### Postconditions

1. Property values are targeted for risk metric evaluation calculations

---

### 3. HasRiskFlags Operation

**Purpose:** Appends automated exception objects onto a specific policy submission profile.

**Description:** Associates risk flags with a submission when automated rules detect threshold breaches or compliance issues.

#### Preconditions

1. Submission core thresholds or rules criteria have been breached

#### Postconditions

1. Submission state is flagged as an active referral profile exception

---

## State Management

### State Definitions

#### 1. SubmissionUnassigned

**Description:** The initial ingestion state of a submission prior to running backend threshold engines.

**Characteristics:**
- Entry point for all new submissions
- No automated evaluation has occurred
- Awaiting triage processing

---

#### 2. SubmissionAutoApproved

**Description:** Clean case path. Risk data falls completely inside low-hazard guidelines without triggering flags.

**Characteristics:**
- Terminal state
- No risk flags detected
- Submission meets all automated approval criteria
- Ready for policy issuance

---

#### 3. SubmissionReferral

**Description:** Referral state path. The risk profiles contain high-capacity values, missing documents, or bad zoning.

**Characteristics:**
- Requires manual underwriter review
- One or more risk flags present
- May contain high-severity issues
- Pending human decision

---

#### 4. SubmissionRejected

**Description:** A definitive out-of-appetite state where properties do not fulfill base policy requirements.

**Characteristics:**
- Terminal state
- Submission does not meet minimum requirements
- No further processing possible
- Broker notification required

---

## Business Rules

### Submission Processing Rules

1. **Unique Identification**
   - Every submission must have a globally unique `submissionId`
   - No duplicate submissions allowed in the system

2. **Complete Submission**
   - Each submission must reference exactly one Broker
   - Each submission must reference exactly one InsuredProperty
   - Incomplete submissions cannot be processed

3. **State Transitions**
   - All submissions start in `SubmissionUnassigned` state
   - Submissions can only reach terminal states (`SubmissionAutoApproved` or `SubmissionRejected`)
   - Once in a terminal state, no further state changes are allowed

### Broker Validation Rules

1. **License Verification**
   - Broker `licenseNumber` must be validated against state licensing databases
   - Only active licenses are accepted

2. **Contact Information**
   - `contactEmail` must conform to standard email format (RFC 5322)
   - Email must be reachable for notification purposes

### Property Validation Rules

1. **Value Constraints**
   - `totalInsurableValue` must be greater than zero
   - Negative or zero values are rejected

2. **Temporal Constraints**
   - `constructionYear` must not be in the future
   - `constructionYear` must be reasonable (e.g., not before 1800)

3. **Geographic Validation**
   - Property address must be complete and valid
   - `floodZone` must be verified against FEMA data

### Risk Flag Rules

1. **Severity-Based Referral**
   - Any risk flag with `severity` = HIGH must have `triggersReferral` = true
   - This is a mandatory invariant that cannot be violated

2. **Automatic Referral Triggers**
   - CAPACITY_BREACH flags typically trigger referral
   - FLOOD_HAZARD in high-risk zones triggers referral
   - COMPLIANCE_GAP with missing critical documents triggers referral

3. **Flag Evaluation**
   - Multiple flags can exist on a single submission
   - The highest severity flag determines the overall risk level
   - Any HIGH severity flag forces the submission to `SubmissionReferral` state

### Automated Triage Logic

1. **Auto-Approval Path**
   - No risk flags detected
   - All property values within acceptable thresholds
   - All required documents present
   - Result: Transition to `SubmissionAutoApproved`

2. **Referral Path**
   - One or more risk flags detected
   - Any HIGH severity flag present
   - Missing required documentation
   - Result: Transition to `SubmissionReferral`

3. **Rejection Path**
   - Property fundamentally out of appetite
   - Critical compliance failures
   - Uninsurable risk characteristics
   - Result: Transition to `SubmissionRejected`

---

## Functional Requirements Summary

### FR-1: Submission Management
The system shall accept, validate, and process commercial property insurance submissions with complete broker and property information.

### FR-2: Broker Management
The system shall maintain broker information and validate license status and contact information.

### FR-3: Property Management
The system shall store and validate property details including location, construction, value, and risk characteristics.

### FR-4: Risk Flag Detection
The system shall automatically detect and flag risk conditions based on property attributes and business rules.

### FR-5: State Management
The system shall manage submission lifecycle through defined states from initial ingestion to terminal approval or rejection.

### FR-6: Relationship Management
The system shall maintain relationships between submissions, brokers, properties, and risk flags.

### FR-7: Event Generation
The system shall emit events for significant state transitions (auto-approval, referral).

### FR-8: Business Rule Enforcement
The system shall enforce all business invariants and validation rules at all times.

---

**End of Functional Requirements Document**