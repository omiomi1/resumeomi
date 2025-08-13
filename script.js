document.addEventListener('DOMContentLoaded', () => {
    const welcomeScreen = document.getElementById('welcome-screen');
    const startButton = document.getElementById('start-button');
    const appContainer = document.getElementById('app-container');

    const formSections = Array.from(document.querySelectorAll('.form-section'));
    const navItems = Array.from(document.querySelectorAll('.nav-item'));
    const prevButtons = Array.from(document.querySelectorAll('.prev-btn'));
    const nextButtons = Array.from(document.querySelectorAll('.next-btn'));

    const resumePreview = document.getElementById('resume-preview');
    const resumePlaceholder = resumePreview.querySelector('.preview-placeholder');

    const skillInput = document.getElementById('skill-input');
    const addSkillBtn = document.getElementById('add-skill-btn');
    const skillTagsContainer = document.getElementById('skill-tags');

    const downloadPdfButton = document.getElementById('download-pdf');
    const shareLinkButton = document.getElementById('share-link');

    let currentSectionIndex = 0;
    let resumeData = {
        personal: {},
        education: [],
        skills: [],
        experience: [],
        projects: [],
        custom: []
    };

    // --- Utility Functions ---

    // Debounce function to limit how often a function is called
    const debounce = (func, delay) => {
        let timeout;
        return function(...args) {
            const context = this;
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(context, args), delay);
        };
    };

    // Clone a template for dynamic sections
    const createDynamicEntry = (sectionId, templateId, fieldNames) => {
        const container = document.getElementById(`${sectionId}-entries`);
        const count = container.children.length;

        const newEntry = document.createElement('div');
        newEntry.className = `${sectionId}-entry`;
        newEntry.dataset.index = count;
        newEntry.innerHTML = `
            ${fieldNames.map(field => `
                <div class="input-group ${field.isInline ? 'input-group-half' : ''}">
                    <label for="${field.id}-${count}">${field.label}</label>
                    <${field.tag || 'input'} type="${field.type || 'text'}" id="${field.id}-${count}" name="${field.id}" placeholder="${field.placeholder || ''}" ${field.isTextarea ? `rows="${field.rows || 3}"` : ''}>
                </div>
            `).join('')}
            ${count > 0 ? '<button class="remove-btn" type="button">x</button>' : ''}
        `;

        if (fieldNames.some(f => f.isInline)) {
            const inlineContainer = document.createElement('div');
            inlineContainer.className = 'input-group input-group-inline';
            const inlineFields = fieldNames.filter(f => f.isInline);
            inlineFields.forEach(field => {
                const groupHalf = newEntry.querySelector(`.input-group-half input[name="${field.id}"]`).parentElement;
                inlineContainer.appendChild(groupHalf);
            });
            newEntry.insertBefore(inlineContainer, newEntry.firstChild);
            fieldNames.filter(f => !f.isInline).forEach(field => {
                newEntry.insertBefore(newEntry.querySelector(`.input-group input[name="${field.id}"]`).parentElement, inlineContainer.nextSibling);
            });
        }
        
        container.appendChild(newEntry);

        // Attach event listeners for new inputs immediately
        newEntry.querySelectorAll('input, textarea').forEach(input => {
            input.addEventListener('input', updateAllDataAndPreviewDebounced);
        });

        const removeButton = newEntry.querySelector('.remove-btn');
        if (removeButton) {
            removeButton.addEventListener('click', () => {
                newEntry.remove();
                updateAllDataAndPreview();
                reindexDynamicEntries(sectionId);
            });
        }
    };

    const reindexDynamicEntries = (sectionId) => {
        const container = document.getElementById(`${sectionId}-entries`);
        Array.from(container.children).forEach((entry, index) => {
            entry.dataset.index = index;
            entry.querySelectorAll('[id]').forEach(el => {
                const oldId = el.id;
                const baseId = oldId.substring(0, oldId.lastIndexOf('-'));
                el.id = `${baseId}-${index}`;
            });
        });
    };

    // --- Welcome Screen Logic ---
    startButton.addEventListener('click', () => {
        welcomeScreen.classList.add('hidden');
        appContainer.classList.remove('hidden');
        showSection(0); // Show the first form section
    });

    // --- Form Navigation Logic ---
    const showSection = (index) => {
        formSections.forEach((section, i) => {
            section.classList.toggle('active', i === index);
        });
        navItems.forEach((item, i) => {
            item.classList.toggle('active', i === index);
        });
        currentSectionIndex = index;
        appContainer.scrollTop = 0; // Scroll to top of app-container
    };

    navItems.forEach((item, index) => {
        item.addEventListener('click', () => showSection(index));
    });

    prevButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (currentSectionIndex > 0) {
                showSection(currentSectionIndex - 1);
            }
        });
    });

    nextButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (currentSectionIndex < formSections.length - 1) {
                showSection(currentSectionIndex + 1);
            } else {
                alert('You\'ve completed the form! Now download or share your resume.');
                // Optional: Scroll to download/share buttons or highlight them
            }
        });
    });

    // --- Dynamic Section Management ---
    document.querySelectorAll('.add-btn').forEach(button => {
        button.addEventListener('click', (event) => {
            const sectionType = event.target.dataset.section;
            let fields = [];
            switch(sectionType) {
                case 'education':
                    fields = [
                        { id: 'degree', label: 'Degree/Course', placeholder: 'Bachelor of Science' },
                        { id: 'university', label: 'University/Institution', placeholder: 'University of Example' },
                        { id: 'edu-start-year', label: 'Start Year', type: 'number', placeholder: '2018', isInline: true },
                        { id: 'edu-end-year', label: 'End Year (or Expected)', type: 'number', placeholder: '2022', isInline: true },
                        { id: 'edu-achievements', label: 'Achievements (comma-separated)', placeholder: 'Dean\'s List, Magna Cum Laude' }
                    ];
                    break;
                case 'experience':
                    fields = [
                        { id: 'job-title', label: 'Job Title', placeholder: 'Software Engineer' },
                        { id: 'company', label: 'Company', placeholder: 'Tech Solutions Inc.' },
                        { id: 'exp-start-date', label: 'Start Date', type: 'month', isInline: true },
                        { id: 'exp-end-date', label: 'End Date (or Present)', type: 'month', isInline: true },
                        { id: 'exp-description', label: 'Description (bullet points)', tag: 'textarea', isTextarea: true, rows: 4, placeholder: '- Developed responsive web apps...\n- Collaborated with teams...' }
                    ];
                    break;
                case 'projects':
                    fields = [
                        { id: 'project-title', label: 'Project Title', placeholder: 'E-commerce Platform' },
                        { id: 'tech-stack', label: 'Technologies Used (comma-separated)', placeholder: 'React, Node.js, MongoDB' },
                        { id: 'project-description', label: 'Description', tag: 'textarea', isTextarea: true, rows: 3, placeholder: '- Designed user authentication...\n- Optimized queries...' },
                        { id: 'project-link', label: 'Project Link (Optional)', type: 'url', placeholder: 'https://github.com/your/project' }
                    ];
                    break;
                case 'custom':
                    fields = [
                        { id: 'custom-title', label: 'Section Title (e.g., Certifications)', placeholder: 'Certifications' },
                        { id: 'custom-content', label: 'Content (comma-separated or bullet points)', tag: 'textarea', isTextarea: true, rows: 4, placeholder: 'AWS Certified Developer\nGoogle Project Management Certificate' }
                    ];
                    break;
            }
            createDynamicEntry(sectionType, `${sectionType}-template`, fields);
        });
    });

    // Initial creation for dynamic sections if they don't have an entry
    if (document.querySelectorAll('#education-entries .education-entry').length === 0) {
        document.querySelector('.add-btn[data-section="education"]').click();
    }
    if (document.querySelectorAll('#experience-entries .experience-entry').length === 0) {
        document.querySelector('.add-btn[data-section="experience"]').click();
    }
    if (document.querySelectorAll('#project-entries .project-entry').length === 0) {
        document.querySelector('.add-btn[data-section="projects"]').click();
    }
    if (document.querySelectorAll('#custom-entries .custom-entry').length === 0) {
        document.querySelector('.add-btn[data-section="custom"]').click();
    }

    // --- Skill Tag Management ---
    const addSkill = () => {
        const skillText = skillInput.value.trim();
        if (skillText && !resumeData.skills.includes(skillText)) {
            resumeData.skills.push(skillText);
            renderSkills();
            skillInput.value = '';
            updateAllDataAndPreview();
        }
    };

    const removeSkill = (skillText) => {
        resumeData.skills = resumeData.skills.filter(skill => skill !== skillText);
        renderSkills();
        updateAllDataAndPreview();
    };

    const renderSkills = () => {
        skillTagsContainer.innerHTML = '';
        resumeData.skills.forEach(skill => {
            const skillTag = document.createElement('div');
            skillTag.className = 'skill-tag';
            skillTag.innerHTML = `
                <span>${skill}</span>
                <button class="remove-tag" type="button">x</button>
            `;
            skillTag.querySelector('.remove-tag').addEventListener('click', () => removeSkill(skill));
            skillTagsContainer.appendChild(skillTag);
        });
        if (resumeData.skills.length > 0) {
            resumePlaceholder.classList.add('hidden');
        }
    };

    addSkillBtn.addEventListener('click', addSkill);
    skillInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); // Prevent form submission
            addSkill();
        }
    });

    // --- Data Collection and Live Preview ---

    const collectData = () => {
        // Personal Info
        resumeData.personal = {
            name: document.getElementById('name').value,
            contact: document.getElementById('contact').value,
            email: document.getElementById('email').value,
            linkedin: document.getElementById('linkedin').value,
            github: document.getElementById('github').value
        };

        // Education
        resumeData.education = Array.from(document.querySelectorAll('#education-entries .education-entry')).map(entry => ({
            degree: entry.querySelector('[name="degree"]').value,
            university: entry.querySelector('[name="university"]').value,
            startYear: entry.querySelector('[name="edu-start-year"]').value,
            endYear: entry.querySelector('[name="edu-end-year"]').value,
            achievements: entry.querySelector('[name="edu-achievements"]').value.split(',').map(s => s.trim()).filter(s => s)
        }));

        // Experience
        resumeData.experience = Array.from(document.querySelectorAll('#experience-entries .experience-entry')).map(entry => ({
            jobTitle: entry.querySelector('[name="job-title"]').value,
            company: entry.querySelector('[name="company"]').value,
            startDate: entry.querySelector('[name="exp-start-date"]').value,
            endDate: entry.querySelector('[name="exp-end-date"]').value,
            description: entry.querySelector('[name="exp-description"]').value.split('\n').map(s => s.trim()).filter(s => s)
        }));

        // Projects
        resumeData.projects = Array.from(document.querySelectorAll('#project-entries .project-entry')).map(entry => ({
            title: entry.querySelector('[name="project-title"]').value,
            techStack: entry.querySelector('[name="tech-stack"]').value.split(',').map(s => s.trim()).filter(s => s),
            description: entry.querySelector('[name="project-description"]').value.split('\n').map(s => s.trim()).filter(s => s),
            link: entry.querySelector('[name="project-link"]').value
        }));

        // Custom Sections
        resumeData.custom = Array.from(document.querySelectorAll('#custom-entries .custom-entry')).map(entry => ({
            title: entry.querySelector('[name="custom-title"]').value,
            content: entry.querySelector('[name="custom-content"]').value.split('\n').map(s => s.trim()).filter(s => s)
        }));

        // Skills are handled separately by addSkill/removeSkill and renderSkills
    };

    const renderResumePreview = () => {
        const { personal, education, skills, experience, projects, custom } = resumeData;

        if (
            !personal.name && !personal.email && !personal.contact &&
            education.length === 0 && skills.length === 0 &&
            experience.length === 0 && projects.length === 0 &&
            custom.length === 0
        ) {
            resumePreview.innerHTML = `
                <div class="preview-placeholder">
                    <span class="placeholder-icon">📄</span>
                    <p>Your resume will appear here in real-time as you type.</p>
                </div>
            `;
            return;
        }

        let html = '';

        // Header Section
        if (personal.name) {
            html += `<div class="resume-header">
                        <h1 class="resume-name">${personal.name}</h1>
                        <div class="resume-contact-info">
                            ${personal.contact ? `<span>${personal.contact}</span>` : ''}
                            ${personal.email ? `<a href="mailto:${personal.email}">${personal.email}</a>` : ''}
                            ${personal.linkedin ? `<a href="${personal.linkedin}" target="_blank">LinkedIn</a>` : ''}
                            ${personal.github ? `<a href="${personal.github}" target="_blank">GitHub</a>` : ''}
                        </div>
                    </div>`;
        }

        // Education Section
        if (education.length > 0 && education.some(edu => edu.degree || edu.university)) {
            html += `<div class="resume-section">
                        <h2>Education</h2>`;
            education.forEach(edu => {
                if (edu.degree || edu.university) {
                    html += `<div class="resume-education-item">
                                <h3>${edu.degree || 'Degree'}</h3>
                                <div class="resume-details">
                                    <span>${edu.university || 'University'}</span>
                                    <span>${edu.startYear}${edu.endYear ? ` - ${edu.endYear}` : ''}</span>
                                </div>
                                ${edu.achievements.length > 0 ? `<ul>${edu.achievements.map(a => `<li>${a}</li>`).join('')}</ul>` : ''}
                            </div>`;
                }
            });
            html += `</div>`;
        }

        // Skills Section
        if (skills.length > 0) {
            html += `<div class="resume-section">
                        <h2>Skills</h2>
                        <div class="resume-skills-list">
                            ${skills.map(skill => `<span class="resume-skill-tag">${skill}</span>`).join('')}
                        </div>
                    </div>`;
        }

        // Experience Section
        if (experience.length > 0 && experience.some(exp => exp.jobTitle || exp.company)) {
            html += `<div class="resume-section">
                        <h2>Experience</h2>`;
            experience.forEach(exp => {
                if (exp.jobTitle || exp.company) {
                    html += `<div class="resume-experience-item">
                                <h3>${exp.jobTitle || 'Job Title'}</h3>
                                <div class="resume-details">
                                    <span>${exp.company || 'Company'}</span>
                                    <span>${exp.startDate}${exp.endDate ? ` - ${exp.endDate}` : ''}</span>
                                </div>
                                ${exp.description.length > 0 ? `<ul>${exp.description.map(d => `<li>${d}</li>`).join('')}</ul>` : ''}
                            </div>`;
                }
            });
            html += `</div>`;
        }

        // Projects Section
        if (projects.length > 0 && projects.some(proj => proj.title)) {
            html += `<div class="resume-section">
                        <h2>Projects</h2>`;
            projects.forEach(proj => {
                if (proj.title) {
                    html += `<div class="resume-project-item">
                                <h3>${proj.title}</h3>
                                ${proj.techStack.length > 0 ? `<p><strong>Tech Stack:</strong> ${proj.techStack.join(', ')}</p>` : ''}
                                ${proj.description.length > 0 ? `<ul>${proj.description.map(d => `<li>${d}</li>`).join('')}</ul>` : ''}
                                ${proj.link ? `<a href="${proj.link}" target="_blank" class="resume-project-link">View Project</a>` : ''}
                            </div>`;
                }
            });
            html += `</div>`;
        }

        // Custom Sections
        if (custom.length > 0 && custom.some(cs => cs.title || cs.content)) {
            custom.forEach(cs => {
                if (cs.title || cs.content) {
                    html += `<div class="resume-section">
                                <h2>${cs.title || 'Custom Section'}</h2>
                                ${cs.content.length > 0 ? `<ul>${cs.content.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
                            </div>`;
                }
            });
        }
        
        resumePreview.innerHTML = html;
        resumePreview.scrollTop = 0; // Scroll preview to top on update
    };

    const updateAllDataAndPreview = () => {
        collectData();
        renderResumePreview();
    };

    // Debounced version for input events to avoid excessive re-renders
    const updateAllDataAndPreviewDebounced = debounce(updateAllDataAndPreview, 300);

    // Attach input listeners to all initial form fields
    document.querySelectorAll('#form-sections input, #form-sections textarea').forEach(input => {
        input.addEventListener('input', updateAllDataAndPreviewDebounced);
    });

    // --- Download & Share ---
    downloadPdfButton.addEventListener('click', () => {
        const element = document.getElementById('resume-preview');
        // Temporarily adjust scale and padding for PDF generation if needed
        const originalScale = element.style.transform;
        const originalPadding = element.style.padding;
        const originalBoxShadow = element.style.boxShadow;
        const originalBackgroundColor = element.style.backgroundColor;
        const originalWidth = element.style.width;
        const originalMaxWidth = element.style.maxWidth;
        const originalMinHeight = element.style.minHeight;

        // Apply styles for better PDF output
        element.style.transform = 'scale(1)'; // Ensure no scaling from CSS
        element.style.padding = '40px'; // A bit more padding for print
        element.style.boxShadow = 'none'; // Remove shadows for print
        element.style.backgroundColor = '#ffffff'; // Ensure white background
        element.style.width = '210mm'; // A4 width
        element.style.maxWidth = 'none'; // No max-width constraint
        element.style.minHeight = '297mm'; // A4 height

        const opt = {
            margin:       [10, 10, 10, 10], // top, left, bottom, right
            filename:     `${resumeData.personal.name || 'resume'}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, logging: true, dpi: 192, letterRendering: true }, // Scale for higher resolution
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).save().then(() => {
            // Restore original styles
            element.style.transform = originalScale;
            element.style.padding = originalPadding;
            element.style.boxShadow = originalBoxShadow;
            element.style.backgroundColor = originalBackgroundColor;
            element.style.width = originalWidth;
            element.style.maxWidth = originalMaxWidth;
            element.style.minHeight = originalMinHeight;
        });
    });

    shareLinkButton.addEventListener('click', () => {
        // For a true shareable link, this would involve a backend to store data
        // and generate a unique URL. For a static site, we can simulate or
        // provide a link that can be copied (e.g., base64 encoding of data).
        const resumeJson = JSON.stringify(resumeData);
        const encodedData = btoa(resumeJson); // Base64 encode the data

        // A realistic share link would be: `https://yourdomain.com/view-resume?data=${encodedData}`
        // For this static demo, we'll just show the encoded data or copy a dummy URL.
        const dummyShareUrl = `https://omkaresumemaker.com/view?data=${encodedData.substring(0, 50)}...`; // Truncate for display
        
        navigator.clipboard.writeText(dummyShareUrl)
            .then(() => {
                alert('Shareable link copied to clipboard! (Note: This is a simulated link for a static site)');
            })
            .catch(err => {
                console.error('Failed to copy: ', err);
                alert('Failed to copy link. Please try again.');
            });
    });

    // Initial render
    updateAllDataAndPreview();
});