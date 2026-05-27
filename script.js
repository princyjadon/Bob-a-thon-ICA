// Form validation and submission handling
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('triageForm');
    const successMessage = document.getElementById('successMessage');
    const submittedData = document.getElementById('submittedData');
    const dataDisplay = document.getElementById('dataDisplay');

    // File upload handling
    const fileInput = document.getElementById('documentUpload');
    const fileList = document.getElementById('fileList');
    const uploadedFiles = [];
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

    // File upload event listeners
    if (fileInput) {
        fileInput.addEventListener('change', handleFileSelect);
        
        // Drag and drop support
        const uploadLabel = document.querySelector('.file-upload-label');
        
        uploadLabel.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadLabel.classList.add('drag-over');
        });
        
        uploadLabel.addEventListener('dragleave', () => {
            uploadLabel.classList.remove('drag-over');
        });
        
        uploadLabel.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadLabel.classList.remove('drag-over');
            const files = e.dataTransfer.files;
            handleFiles(files);
        });
    }

    function handleFileSelect(e) {
        const files = e.target.files;
        handleFiles(files);
    }

    function handleFiles(files) {
        Array.from(files).forEach(file => {
            // Validate file size
            if (file.size > MAX_FILE_SIZE) {
                alert(`File "${file.name}" is too large. Maximum size is 10MB.`);
                return;
            }

            // Validate file type
            const allowedTypes = [
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'image/jpeg',
                'image/jpg',
                'image/png',
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            ];

            if (!allowedTypes.includes(file.type)) {
                alert(`File "${file.name}" has an unsupported format.`);
                return;
            }

            // Check if file already added
            if (uploadedFiles.some(f => f.name === file.name && f.size === file.size)) {
                alert(`File "${file.name}" is already added.`);
                return;
            }

            uploadedFiles.push(file);
            displayFile(file);
        });
    }

    function displayFile(file) {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        
        const fileExtension = file.name.split('.').pop().toUpperCase();
        const fileSize = formatFileSize(file.size);
        
        fileItem.innerHTML = `
            <div class="file-info">
                <div class="file-icon">${fileExtension}</div>
                <div class="file-details">
                    <div class="file-name">${file.name}</div>
                    <div class="file-size">${fileSize}</div>
                </div>
            </div>
            <button type="button" class="file-remove" data-filename="${file.name}" title="Remove file">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>
        `;
        
        fileList.appendChild(fileItem);
        
        // Add remove event listener
        const removeBtn = fileItem.querySelector('.file-remove');
        removeBtn.addEventListener('click', () => removeFile(file.name, fileItem));
    }

    function removeFile(filename, fileItem) {
        const index = uploadedFiles.findIndex(f => f.name === filename);
        if (index > -1) {
            uploadedFiles.splice(index, 1);
        }
        fileItem.remove();
        
        // Reset file input if no files left
        if (uploadedFiles.length === 0) {
            fileInput.value = '';
        }
    }

    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    // Format currency input
    const tivInput = document.getElementById('tiv');
    tivInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/[^\d.]/g, '');
        
        // Ensure only one decimal point
        const parts = value.split('.');
        if (parts.length > 2) {
            value = parts[0] + '.' + parts.slice(1).join('');
        }
        
        // Limit decimal places to 2
        if (parts[1] && parts[1].length > 2) {
            value = parts[0] + '.' + parts[1].substring(0, 2);
        }
        
        e.target.value = value;
    });

    // Format TIV on blur
    tivInput.addEventListener('blur', function(e) {
        if (e.target.value) {
            const num = parseFloat(e.target.value);
            if (!isNaN(num)) {
                e.target.value = num.toFixed(2);
            }
        }
    });

    // NAICS Code validation - only allow numbers
    const naicsInput = document.getElementById('naicsCode');
    naicsInput.addEventListener('input', function(e) {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // Year Built validation
    const yearBuiltInput = document.getElementById('yearBuilt');
    yearBuiltInput.addEventListener('input', function(e) {
        const currentYear = new Date().getFullYear();
        const value = parseInt(e.target.value);
        
        if (value && (value < 1800 || value > currentYear + 5)) {
            setError('yearBuilt', 'Year must be between 1800 and ' + (currentYear + 5));
        } else {
            clearError('yearBuilt');
        }
    });

    // Form submission
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.addEventListener('click', handleSubmitClick);

    async function handleSubmitClick(e) {
        e.preventDefault();
        
        clearAllErrors();
        
        if (!validateForm()) {
            return;
        }

        const formData = getFormData();
        
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
        
        try {
            const evaluationResult = await evaluateSubmissionWithMCP(formData);
            
            form.classList.add('hidden');
            displaySubmittedData(formData);
            displayEvaluationResult(evaluationResult);
            successMessage.classList.remove('hidden');
            submittedData.classList.remove('hidden');
            successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            console.log('Submitted Data:', formData);
            console.log('Evaluation Result:', evaluationResult);
        } catch (error) {
            console.error('Evaluation failed:', error);
            alert('Submission evaluation failed. Please try again.');
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
        }
    }

    // Form reset
    form.addEventListener('reset', function() {
        clearAllErrors();
        setTimeout(() => {
            // Clear any formatted values
            tivInput.value = '';
        }, 0);
    });

    // Validation functions
    function validateForm() {
        let isValid = true;

        // Business Name
        const businessName = document.getElementById('businessName').value.trim();
        if (!businessName) {
            setError('businessName', 'Business name is required');
            isValid = false;
        } else if (businessName.length < 2) {
            setError('businessName', 'Business name must be at least 2 characters');
            isValid = false;
        }

        // Address
        const address = document.getElementById('address').value.trim();
        if (!address) {
            setError('address', 'Address is required');
            isValid = false;
        } else if (address.length < 10) {
            setError('address', 'Please enter a complete address');
            isValid = false;
        }

        // TIV
        const tiv = document.getElementById('tiv').value.trim();
        if (!tiv) {
            setError('tiv', 'Total Insured Value is required');
            isValid = false;
        } else {
            const tivNum = parseFloat(tiv);
            if (isNaN(tivNum) || tivNum <= 0) {
                setError('tiv', 'Please enter a valid positive amount');
                isValid = false;
            } else if (tivNum > 999999999999.99) {
                setError('tiv', 'Amount is too large');
                isValid = false;
            }
        }

        // NAICS Code
        const naicsCode = document.getElementById('naicsCode').value.trim();
        if (!naicsCode) {
            setError('naicsCode', 'NAICS code is required');
            isValid = false;
        } else if (!/^\d{6}$/.test(naicsCode)) {
            setError('naicsCode', 'NAICS code must be exactly 6 digits');
            isValid = false;
        }

        // Year Built (optional but validate if provided)
        const yearBuilt = document.getElementById('yearBuilt').value.trim();
        if (yearBuilt) {
            const year = parseInt(yearBuilt);
            const currentYear = new Date().getFullYear();
            if (isNaN(year) || year < 1800 || year > currentYear + 5) {
                setError('yearBuilt', 'Year must be between 1800 and ' + (currentYear + 5));
                isValid = false;
            }
        }

        return isValid;
    }

    function setError(fieldId, message) {
        const field = document.getElementById(fieldId);
        const errorElement = document.getElementById(fieldId + 'Error');
        
        field.classList.add('error');
        errorElement.textContent = message;
        
        // Remove error on input
        field.addEventListener('input', function() {
            clearError(fieldId);
        }, { once: true });
    }

    function clearError(fieldId) {
        const field = document.getElementById(fieldId);
        const errorElement = document.getElementById(fieldId + 'Error');
        
        field.classList.remove('error');
        errorElement.textContent = '';
    }

    function clearAllErrors() {
        const errorMessages = document.querySelectorAll('.error-message');
        errorMessages.forEach(error => error.textContent = '');
        
        const errorFields = document.querySelectorAll('.error');
        errorFields.forEach(field => field.classList.remove('error'));
    }

    function getFormData() {
        const tivValue = parseFloat(document.getElementById('tiv').value);
        const hasNoKnownLossLetter = document.getElementById('hasNoKnownLossLetter').value;
        const hasWindstormMitigationReport = document.getElementById('hasWindstormMitigationReport').value;
        
        return {
            businessName: document.getElementById('businessName').value.trim(),
            address: document.getElementById('address').value.trim(),
            tiv: tivValue,
            tivFormatted: formatCurrency(tivValue),
            naicsCode: document.getElementById('naicsCode').value.trim(),
            yearBuilt: document.getElementById('yearBuilt').value.trim() || 'Not provided',
            constructionType: document.getElementById('constructionType').value || 'Not provided',
            floodZone: document.getElementById('floodZone').value || 'Not provided',
            hasNoKnownLossLetter: hasNoKnownLossLetter === 'true' ? true : (hasNoKnownLossLetter === 'false' ? false : null),
            hasWindstormMitigationReport: hasWindstormMitigationReport === 'true' ? true : (hasWindstormMitigationReport === 'false' ? false : null),
            submittedAt: new Date().toISOString()
        };
    }

    function displaySubmittedData(data) {
        const constructionTypeLabels = {
            'frame': 'Frame',
            'joisted-masonry': 'Joisted Masonry',
            'non-combustible': 'Non-Combustible',
            'masonry-non-combustible': 'Masonry Non-Combustible',
            'modified-fire-resistive': 'Modified Fire Resistive',
            'fire-resistive': 'Fire Resistive'
        };

        const formatBooleanValue = (value) => {
            if (value === true) return 'Yes';
            if (value === false) return 'No';
            return 'Not provided';
        };

        const displayData = [
            { label: 'Business Name', value: data.businessName },
            { label: 'Address', value: data.address },
            { label: 'Total Insured Value', value: data.tivFormatted },
            { label: 'NAICS Code', value: data.naicsCode },
            { label: 'Year Built', value: data.yearBuilt },
            {
                label: 'Construction Type',
                value: data.constructionType !== 'Not provided'
                    ? constructionTypeLabels[data.constructionType]
                    : data.constructionType
            },
            { label: 'Flood Zone', value: data.floodZone },
            { label: 'No Known Loss Letter', value: formatBooleanValue(data.hasNoKnownLossLetter) },
            { label: 'Windstorm Mitigation Report', value: formatBooleanValue(data.hasWindstormMitigationReport) }
        ];

        dataDisplay.innerHTML = displayData.map(item =>
            '<div class="data-item">' +
                '<div class="data-label">' + item.label + ':</div>' +
                '<div class="data-value">' + item.value + '</div>' +
            '</div>'
        ).join('');
    }

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }
});

// Evaluate submission using MCP Context Studio server
async function evaluateSubmissionWithMCP(formData) {
    // Get logged-in broker information from session
    const userSession = sessionStorage.getItem('userSession');
    let brokerInfo = {
        brokerId: "brk_default",
        brokerName: "Default Broker",
        licenseNumber: "AUTO-GEN-LIC",
        agencyName: "Auto Generated",
        contactEmail: "broker@example.com",
        contactPhone: "+1-555-0000",
        isActiveAppointment: true
    };

    // If user is logged in as a broker, use their information
    if (userSession) {
        try {
            const userData = JSON.parse(userSession);
            if (userData.userType === 'broker') {
                brokerInfo = {
                    brokerId: 'brk_' + userData.username,
                    brokerName: userData.name,
                    licenseNumber: 'LIC-' + userData.username.toUpperCase(),
                    agencyName: userData.name + ' Insurance Agency',
                    contactEmail: userData.email,
                    contactPhone: '+1-555-' + Math.floor(Math.random() * 10000).toString().padStart(4, '0'),
                    isActiveAppointment: true
                };
            }
        } catch (error) {
            console.error('Error parsing user session:', error);
        }
    }

    // Prepare submission data for MCP evaluation
    const submission = {
        submissionId: 'sub_' + Date.now() + '_' + new Date().toISOString().replace(/[:.]/g, '-'),
        submissionTimestamp: new Date().toISOString(),
        submissionDate: new Date().toISOString(),
        effectiveDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        expirationDate: new Date(Date.now() + 395 * 24 * 60 * 60 * 1000).toISOString(),
        policyType: "PROPERTY",
        requestedCoverage: formData.tiv,
        status: "UNASSIGNED",
        broker: brokerInfo,
        property: {
            propertyId: 'prop_' + Date.now(),
            businessName: formData.businessName,
            streetAddress: formData.address,
            city: "Unknown",
            state: "Unknown",
            zipCode: "00000",
            constructionYear: formData.yearBuilt !== 'Not provided' ? parseInt(formData.yearBuilt) : null,
            totalInsurableValue: formData.tiv,
            floodZone: formData.floodZone !== 'Not provided' ? formData.floodZone : "X",
            naicsCode: formData.naicsCode,
            hasNoKnownLossLetter: formData.hasNoKnownLossLetter !== null ? formData.hasNoKnownLossLetter : true,
            hasWindstormMitigationReport: formData.hasWindstormMitigationReport !== null ? formData.hasWindstormMitigationReport : false,
            constructionType: formData.constructionType !== 'Not provided' ? formData.constructionType : null
        },
        evaluationContext: {
            contextId: "ctx_df202d5c5d0d",
            ontologyName: "Commercial Lines Underwriting Triage",
            evaluationTimestamp: new Date().toISOString()
        }
    };

    try {
        console.log('Calling MCP Context Studio for evaluation...');
        
        // Call backend API which connects to MCP Context Studio
        const response = await fetch('/api/evaluate-submission', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                submission: submission
            })
        });

        if (!response.ok) {
            throw new Error('API error: ' + response.status);
        }

        const result = await response.json();
        
        if (result.success) {
            console.log('MCP evaluation successful');
            return result.evaluation;
        } else {
            console.warn('MCP evaluation failed, using fallback');
            return result.fallback || await simulateTriageEvaluation(submission);
        }
        
    } catch (error) {
        console.error('MCP Evaluation Error:', error);
        console.log('Falling back to local evaluation');
        return await simulateTriageEvaluation(submission);
    }
}

// Simulate triage evaluation based on business rules
async function simulateTriageEvaluation(submission) {
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const riskFlags = [];
    const validationChecks = [];
    
    const tiv = submission.property.totalInsurableValue;
    const tivCheck = {
        rule: "Total Insurable Value must be positive",
        result: tiv > 0 ? "PASS" : "FAIL",
        value: tiv
    };
    validationChecks.push(tivCheck);
    
    const capacityLimit = 5000000;
    if (tiv > capacityLimit) {
        riskFlags.push({
            flagId: 'flag_' + Date.now() + '_1',
            flagType: "CAPACITY_BREACH",
            severity: "HIGH",
            description: 'TIV of $' + tiv.toLocaleString() + ' exceeds capacity limit of $' + capacityLimit.toLocaleString(),
            triggeredBy: "totalInsurableValue",
            triggersReferral: true,
            violatesThreshold: true,
            hasMissingDocument: false
        });
    }
    
    const currentYear = new Date().getFullYear();
    if (submission.property.constructionYear) {
        const yearCheck = {
            rule: "Construction year cannot be future date",
            result: submission.property.constructionYear <= currentYear ? "PASS" : "FAIL",
            value: submission.property.constructionYear
        };
        validationChecks.push(yearCheck);
        
        if (submission.property.constructionYear > currentYear) {
            riskFlags.push({
                flagId: 'flag_' + Date.now() + '_2',
                flagType: "COMPLIANCE_GAP",
                severity: "HIGH",
                description: "Construction year is in the future",
                triggeredBy: "constructionYear",
                triggersReferral: true,
                violatesThreshold: true,
                hasMissingDocument: false
            });
        }
    }
    
    if (submission.property.hasNoKnownLossLetter === false) {
        riskFlags.push({
            flagId: 'flag_' + Date.now() + '_3',
            flagType: "COMPLIANCE_GAP",
            severity: "MEDIUM",
            description: "No Known Loss Letter is missing",
            triggeredBy: "hasNoKnownLossLetter",
            triggersReferral: true,
            violatesThreshold: false,
            hasMissingDocument: true
        });
    }
    
    if (submission.property.hasWindstormMitigationReport === false) {
        const highRiskZones = ['A', 'AE', 'AH', 'AO', 'V', 'VE'];
        if (highRiskZones.includes(submission.property.floodZone)) {
            riskFlags.push({
                flagId: 'flag_' + Date.now() + '_4',
                flagType: "COMPLIANCE_GAP",
                severity: "MEDIUM",
                description: "Windstorm Mitigation Report is missing for high-risk flood zone",
                triggeredBy: "hasWindstormMitigationReport",
                triggersReferral: true,
                violatesThreshold: false,
                hasMissingDocument: true
            });
        }
    }
    
    let recommendedState;
    let outcome;
    
    if (riskFlags.length === 0) {
        recommendedState = "SubmissionAutoApproved";
        outcome = "AUTO_APPROVED";
    } else {
        recommendedState = "SubmissionReferral";
        outcome = "REFERRAL_REQUIRED";
    }
    
    return {
        submissionId: submission.submissionId,
        contextId: submission.evaluationContext.contextId,
        evaluationTimestamp: new Date().toISOString(),
        initialState: "SubmissionUnassigned",
        validationChecks: validationChecks,
        riskFlags: riskFlags,
        triageDecision: {
            recommendedState: recommendedState,
            confidence: riskFlags.length === 0 ? "HIGH" : "MEDIUM",
            reasoning: riskFlags.length === 0 
                ? ["All validation checks passed", "No risk flags detected", "TIV within capacity limits"]
                : riskFlags.map(flag => flag.description),
            autoApprovalEligible: riskFlags.length === 0
        },
        stateTransition: {
            from: "SubmissionUnassigned",
            to: recommendedState,
            transitionValid: true,
            isTerminalState: recommendedState === "SubmissionAutoApproved"
        },
        summary: {
            outcome: outcome,
            finalState: recommendedState,
            totalValidationChecks: validationChecks.length,
            checksPass: validationChecks.filter(c => c.result === "PASS").length,
            checksFail: validationChecks.filter(c => c.result === "FAIL").length,
            riskFlagsCount: riskFlags.length,
            requiresManualReview: riskFlags.length > 0
        }
    };
}

// Display evaluation result
function displayEvaluationResult(evaluation) {
    const submittedData = document.getElementById('submittedData');
    
    const evaluationSection = document.createElement('div');
    evaluationSection.className = 'evaluation-result';
    
    const outcomeClass = evaluation.summary.outcome === 'AUTO_APPROVED' ? 'approved' : 'referral';
    const outcomeBadge = evaluation.summary.outcome === 'AUTO_APPROVED' ? '✓' : '⚠';
    
    let riskFlagsHTML = '';
    if (evaluation.riskFlags.length > 0) {
        riskFlagsHTML = '<h3>Risk Flags (' + evaluation.riskFlags.length + ')</h3><div class="risk-flags">';
        evaluation.riskFlags.forEach(flag => {
            riskFlagsHTML += '<div class="risk-flag ' + flag.severity.toLowerCase() + '">' +
                '<div class="flag-header">' +
                    '<span class="flag-type">' + flag.flagType + '</span>' +
                    '<span class="flag-severity">' + flag.severity + '</span>' +
                '</div>' +
                '<div class="flag-description">' + flag.description + '</div>' +
            '</div>';
        });
        riskFlagsHTML += '</div>';
    } else {
        riskFlagsHTML = '<p class="no-flags">✓ No risk flags detected</p>';
    }
    
    let reasoningHTML = '<h3>Decision Reasoning</h3><ul class="reasoning-list">';
    evaluation.triageDecision.reasoning.forEach(reason => {
        reasoningHTML += '<li>' + reason + '</li>';
    });
    reasoningHTML += '</ul>';
    
    let manualReviewHTML = '';
    if (evaluation.summary.requiresManualReview) {
        manualReviewHTML = '<div class="manual-review-notice">' +
            '<strong>⚠ Manual Review Required</strong>' +
            '<p>This submission requires underwriter review before approval.</p>' +
        '</div>';
    }
    
    evaluationSection.innerHTML = 
        '<h2>Underwriting Triage Evaluation</h2>' +
        '<div class="evaluation-summary ' + outcomeClass + '">' +
            '<div class="outcome-badge">' + outcomeBadge + ' ' + evaluation.summary.outcome.replace('_', ' ') + '</div>' +
            '<div class="state-info"><strong>Final State:</strong> ' + evaluation.stateTransition.to + '</div>' +
        '</div>' +
        '<div class="evaluation-details">' +
            '<h3>Validation Results</h3>' +
            '<div class="validation-stats">' +
                '<span class="stat-item"><strong>Total Checks:</strong> ' + evaluation.summary.totalValidationChecks + '</span>' +
                '<span class="stat-item pass"><strong>Passed:</strong> ' + evaluation.summary.checksPass + '</span>' +
                '<span class="stat-item fail"><strong>Failed:</strong> ' + evaluation.summary.checksFail + '</span>' +
            '</div>' +
            riskFlagsHTML +
            reasoningHTML +
            manualReviewHTML +
        '</div>';
    
    submittedData.appendChild(evaluationSection);
}

// Reset success message and show form again
function resetSuccessMessage() {
    const form = document.getElementById('triageForm');
    const successMessage = document.getElementById('successMessage');
    const submittedData = document.getElementById('submittedData');
    
    successMessage.classList.add('hidden');
    submittedData.classList.add('hidden');
    
    form.reset();
    form.classList.remove('hidden');
    
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Made with Bob
