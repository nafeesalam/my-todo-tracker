// --- WEB AUDIO API SFX UTILITY ---
        const SFX = {
            ctx: null,
            init() {
                if (!this.ctx) {
                    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
                }
            },
            click() { // High volume strong click for primary Add action buttons
                this.init();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(550, this.ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(180, this.ctx.currentTime + 0.08);
                gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.005, this.ctx.currentTime + 0.08);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + 0.08);
            },
            softClick() { // Premium soft UI click for standard utilities/icons
                this.init();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, this.ctx.currentTime);
                gain.gain.setValueAtTime(0.02, this.ctx.currentTime); // Bahut soft volume
                gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + 0.04);
            },
            success() { // Premium, light and muted success notification chime
                this.init();
                const t = this.ctx.currentTime;
                const notes = [523.25, 659.25, 783.99];
                notes.forEach((freq, i) => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, t + i * 0.04);
                    gain.gain.setValueAtTime(0.03, t + i * 0.04); // Kam volume taaki gaming feel na aaye
                    gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.18);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(t + i * 0.04);
                    osc.stop(t + i * 0.04 + 0.18);
                });
            },
            wrong() { // Double low buzzer style sound to indicate an invalid action
                this.init();
                const t = this.ctx.currentTime;
                [160, 150].forEach((freq, i) => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, t + i * 0.08);
                    gain.gain.setValueAtTime(0.05, t + i * 0.08);
                    gain.gain.linearRampToValueAtTime(0.001, t + i * 0.08 + 0.15);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(t + i * 0.08);
                    osc.stop(t + i * 0.08 + 0.15);
                });
            },
            delete() { // Subtle and quiet item drop action sound
                this.init();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(180, this.ctx.currentTime);
                osc.frequency.linearRampToValueAtTime(70, this.ctx.currentTime + 0.2);
                gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + 0.2);
            },
            swipeSfx() { // Smooth, modern swipe noise for swapping and changes
                this.init();
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(180, this.ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(420, this.ctx.currentTime + 0.25);
                gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.03, this.ctx.currentTime + 0.1); // subtle volume
                gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start();
                osc.stop(this.ctx.currentTime + 0.25);
            }
        };

        // Standard App State Definition
        const MONTHS_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        let selectedMonthIdx = 6; // July
        let selectedYear = 2026;
        let activeCategoryId = null;
        let currentlyEditingTodoId = null;

        let pieChartObj = null;
        let lineChartObj = null;

        let appState = {};

        function loadSystemDatabase() {
            try {
                const stored = localStorage.getItem("ultimate_progress_tracker_db_v3");
                if (stored) {
                    appState = JSON.parse(stored);
                } else {
                    appState = {};
                }
            } catch (e) {
                appState = {};
            }
            normalizeAppStateCompletionDays();
        }

        function saveSystemDatabase() {
            localStorage.setItem("ultimate_progress_tracker_db_v3", JSON.stringify(appState));
        }

        function getContextKey() {
            return `${selectedYear}_${selectedMonthIdx}`;
        }

        function getCurrentCategoriesArray() {
            const key = getContextKey();
            if (!appState[key]) {
                appState[key] = { alteredMonthName: "", categories: [] };
            }
            if (!appState[key].categories) appState[key].categories = [];
            return appState[key].categories;
        }

        function getCurrentAlteredMonthName() {
            const key = getContextKey();
            return appState[key] ? appState[key].alteredMonthName : "";
        }

        function setCurrentAlteredMonthName(val) {
            const key = getContextKey();
            if (!appState[key]) {
                appState[key] = { alteredMonthName: "", categories: [] };
            }
            appState[key].alteredMonthName = val;
        }

        function getDaysInMonthForContext(year, monthIdx) {
            return new Date(year, monthIdx + 1, 0).getDate();
        }

        // Returns the real-world current year/month/day (device clock), used to
        // decide whether the quick-checkbox should track "today" specifically.
        function getRealTodayInfo() {
            const now = new Date();
            return { year: now.getFullYear(), monthIdx: now.getMonth(), day: now.getDate() };
        }

        // Returns true only if the given year/monthIdx/day is strictly before the
        // device's real current date. Today and future dates return false, meaning
        // they remain editable in the progress matrix.
        function isDateBeforeRealToday(year, monthIdx, day) {
            const today = getRealTodayInfo();
            if (year !== today.year) return year < today.year;
            if (monthIdx !== today.monthIdx) return monthIdx < today.monthIdx;
            return day < today.day;
        }

        // Returns true only if the given year/monthIdx is strictly before the
        // device's real current month (day is ignored — this checks the whole
        // month context, used to lock out category creation in past months
        // that were left empty).
        function isMonthBeforeRealToday(year, monthIdx) {
            const today = getRealTodayInfo();
            if (year !== today.year) return year < today.year;
            return monthIdx < today.monthIdx;
        }

        // True only when the month/year currently being viewed is the real current month/year.
        function isViewingCurrentRealMonth() {
            const t = getRealTodayInfo();
            return t.year === selectedYear && t.monthIdx === selectedMonthIdx;
        }

        // Schedules a silent re-render right after local midnight so that, if the
        // page is left open across the day boundary, today's quick-checkboxes flip
        // back to unchecked automatically (without needing a page refresh).
        function scheduleMidnightAutoRefresh() {
            const now = new Date();
            const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
            const msUntilMidnight = nextMidnight.getTime() - now.getTime();
            setTimeout(() => {
                renderTasksWorkspaceArea();
                renderProgressMatrixCalendarBoard();
                rebuildAnalyticsVisualGraphs();
                scheduleMidnightAutoRefresh();
            }, msUntilMidnight);
        }

        function normalizeTodoCompletionDays(todo, daysInMonth) {
            if (!todo) return;
            if (!Array.isArray(todo.completionDays)) {
                todo.completionDays = [];
            }
            todo.completionDays = todo.completionDays.filter(day => Number.isInteger(day) && day >= 1 && day <= daysInMonth);
            todo.completed = todo.completionDays.length > 0;
            todo.completionDate = todo.completed ? todo.completionDays[0] : null;
        }

        function normalizeAppStateCompletionDays() {
            Object.entries(appState).forEach(([ctxKey, ctx]) => {
                if (!ctx || !Array.isArray(ctx.categories)) return;
                const [yearText, monthText] = ctxKey.split("_");
                const year = Number(yearText);
                const monthIdx = Number(monthText);
                const daysInMonth = Number.isFinite(year) && Number.isFinite(monthIdx) ? getDaysInMonthForContext(year, monthIdx) : 31;
                ctx.categories.forEach(cat => {
                    if (!cat || !Array.isArray(cat.todos)) return;
                    cat.todos.forEach(todo => normalizeTodoCompletionDays(todo, daysInMonth));
                });
            });
        }

        function triggerRightWorkspaceAnimation() {
            const container = document.getElementById("rightWorkspaceContainer");
            container.classList.remove("fade-slide-animate");
            void container.offsetWidth;
            container.classList.add("fade-slide-animate");
        }

        function triggerToastNotification(message, isError = false) {
            if (isError) {
                SFX.wrong(); // Wrong alert validation tone
            } else {
                SFX.success(); // Normal success arpeggio tone
            }

            const container = document.getElementById("toastContainer");
            const toast = document.createElement("div");
            toast.className = `toast ${isError ? 'error-alert' : ''}`;

            if (isError) {
                toast.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:var(--accent-pink)"></i> <span>${message}</span>`;
            } else {
                toast.innerHTML = `<i class="fa-solid fa-circle-check" style="color:var(--primary-purple-light)"></i> <span>${message}</span>`;
            }

            container.appendChild(toast);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    toast.classList.add("show");
                });
            });
            setTimeout(() => {
                toast.classList.remove("show");
                toast.addEventListener("transitionend", () => toast.remove(), { once: true });
            }, 3500);
        }

        function assignKeyboardEnterTrigger(inputId, buttonId) {
            document.getElementById(inputId).addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    document.getElementById(buttonId).click();
                }
            });
        }

        function renderSidebarCategoriesPanel() {
            const container = document.getElementById("categoriesContainer");
            container.innerHTML = "";
            const targetArray = getCurrentCategoriesArray();
            const sidebarEl = document.getElementById("appSidebar");
            const isPastMonth = isMonthBeforeRealToday(selectedYear, selectedMonthIdx);

            if (sidebarEl) {
                sidebarEl.classList.toggle("locked-faded", isPastMonth);
            }

            if (targetArray.length === 0) {
                container.innerHTML = `
                    <div style="padding: 30px 15px; text-align: center; color: var(--text-muted); font-size:0.85rem;">
                        <i class="fa-solid fa-folder-open" style="font-size:1.5rem; margin-bottom:10px; display:block; opacity:0.3;"></i>
                        No tracking spaces found in this month.
                    </div>`;
                return;
            }
            targetArray.forEach((cat, index) => {
                const item = document.createElement("div");
                item.className = `category-item ${cat.id === activeCategoryId ? 'active' : ''}`;
                item.setAttribute("id", `dom_cat_${cat.id}`);
                item.addEventListener("click", (e) => {
                    if (e.target.closest('.actions-united') || e.target.closest('.toggle-icon-btn') || e.target.closest('.inline-edit-input')) return;
                    SFX.softClick();
                    activeCategoryId = cat.id;
                    currentlyEditingTodoId = null;
                    deactivateTimeSettingPanelUI();
                    updateGlobalViewPipes(false);
                });

                const header = document.createElement("div");
                header.className = "category-header";

                const titleBox = document.createElement("div");
                titleBox.className = "category-title-container";

                const toggleIco = document.createElement("i");
                toggleIco.className = `fa-solid fa-caret-down toggle-icon-btn ${cat.collapsed ? 'collapsed' : ''}`;
                toggleIco.addEventListener("click", (event) => {
                    event.stopPropagation();
                    SFX.softClick();
                    cat.collapsed = !cat.collapsed;
                    saveSystemDatabase();
                    renderSidebarCategoriesPanel();
                });

                const nameLabel = document.createElement("span");
                nameLabel.className = "category-title-text";
                nameLabel.textContent = cat.name;

                titleBox.appendChild(toggleIco);
                titleBox.appendChild(nameLabel);
                header.appendChild(titleBox);

                const unitedActionsGroup = document.createElement("div");
                unitedActionsGroup.className = "actions-united";

                const arrowUpIco = document.createElement("i");
                arrowUpIco.className = "fa-solid fa-arrow-up";
                arrowUpIco.title = "Move Up";
                arrowUpIco.addEventListener("click", (event) => {
                    event.stopPropagation();
                    SFX.swipeSfx(); // Swipe sound applied for reordering up
                    reorderCategorySequences(index, -1);
                });

                const arrowDownIco = document.createElement("i");
                arrowDownIco.className = "fa-solid fa-arrow-down";
                arrowDownIco.title = "Move Down";
                arrowDownIco.addEventListener("click", (event) => {
                    event.stopPropagation();
                    SFX.swipeSfx(); // Swipe sound applied for reordering down
                    reorderCategorySequences(index, 1);
                });

                const dotsIco = document.createElement("i");
                dotsIco.className = "fa-solid fa-ellipsis-vertical";
                dotsIco.addEventListener("click", (event) => {
                    event.stopPropagation();
                    SFX.softClick();
                    toggleCategoryDropdownMenu(cat.id);
                });

                const dropdown = document.createElement("div");
                dropdown.className = "category-menu-dropdown";
                dropdown.setAttribute("id", `dropdown_cat_${cat.id}`);

                const renameMenuItem = document.createElement("div");
                renameMenuItem.className = "category-menu-item";
                renameMenuItem.innerHTML = `<i class="fa-solid fa-pencil"></i> Rename`;
                renameMenuItem.addEventListener("click", (event) => {
                    event.stopPropagation();
                    SFX.softClick();
                    closeAllCategoryDropdowns();
                    activateCategoryInlineRename(cat.id, nameLabel);
                });

                const deleteMenuItem = document.createElement("div");
                deleteMenuItem.className = "category-menu-item danger";
                deleteMenuItem.innerHTML = `<i class="fa-solid fa-trash-can"></i> Delete`;
                deleteMenuItem.addEventListener("click", (event) => {
                    event.stopPropagation();
                    closeAllCategoryDropdowns();
                    executeCategoryDeletionSequence(cat.id);
                });

                dropdown.appendChild(renameMenuItem);
                dropdown.appendChild(deleteMenuItem);
                unitedActionsGroup.appendChild(arrowUpIco);
                unitedActionsGroup.appendChild(arrowDownIco);
                unitedActionsGroup.appendChild(dotsIco);
                header.appendChild(unitedActionsGroup);
                header.appendChild(dropdown);
                item.appendChild(header);

                const nestedSubList = document.createElement("div");
                nestedSubList.className = `todo-sub-list ${cat.collapsed ? 'hidden' : ''}`;
                if (!cat.todos || cat.todos.length === 0) {
                    nestedSubList.innerHTML = `<div style="font-size:0.75rem; color:var(--text-muted); font-style:italic;"><i class="fa-solid fa-circle-minus"></i> Empty track</div>`;
                } else {
                    cat.todos.forEach(td => {
                        const rowItem = document.createElement("div");
                        rowItem.className = "todo-item-sidebar";
                        let crossedStyle = td.completed ? 'text-decoration: line-through; opacity: 0.4;' : '';
                        let checkIcoStr = td.completed ? '<i class="fa-solid fa-square-check" style="color:#24b47e;"></i>' : '<i class="fa-solid fa-square" style="opacity:0.3;"></i>';
                        rowItem.innerHTML = `
                            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:180px; ${crossedStyle}">${checkIcoStr} ${td.name}</span>
                            <span style="font-size:0.7rem; color:var(--primary-purple-light); font-weight:500;">${td.startTime || '09:00 AM'}</span>
                        `;
                        nestedSubList.appendChild(rowItem);
                    });
                }
                item.appendChild(nestedSubList);
                container.appendChild(item);
            });
        }

        function closeAllCategoryDropdowns() {
            document.querySelectorAll(".category-menu-dropdown.open").forEach(d => d.classList.remove("open"));
        }

        function toggleCategoryDropdownMenu(categoryId) {
            const dropdown = document.getElementById(`dropdown_cat_${categoryId}`);
            if (!dropdown) return;
            const wasOpen = dropdown.classList.contains("open");
            closeAllCategoryDropdowns();
            if (!wasOpen) dropdown.classList.add("open");
        }
        document.addEventListener("click", () => closeAllCategoryDropdowns());

        function reorderCategorySequences(index, shiftDirection) {
            const targetArray = getCurrentCategoriesArray();
            const targetIndex = index + shiftDirection;
            if (targetIndex < 0 || targetIndex >= targetArray.length) return;
            const temp = targetArray[index];
            targetArray[index] = targetArray[targetIndex];
            targetArray[targetIndex] = temp;
            saveSystemDatabase();
            updateGlobalViewPipes(false);
        }

        function executeCategoryDeletionSequence(categoryId) {
            SFX.delete();
            const domNode = document.getElementById(`dom_cat_${categoryId}`);
            if (domNode) {
                domNode.classList.add("pop-out");
                domNode.addEventListener("animationend", () => {
                    finalizeCategoryDeletion(categoryId);
                }, { once: true });
            } else {
                finalizeCategoryDeletion(categoryId);
            }
        }

        function finalizeCategoryDeletion(categoryId) {
            const targetArray = getCurrentCategoriesArray();
            const index = targetArray.findIndex(c => c.id === categoryId);
            if (index !== -1) {
                targetArray.splice(index, 1);
            }
            if (activeCategoryId === categoryId) {
                activeCategoryId = targetArray.length > 0 ? targetArray[0].id : null;
                currentlyEditingTodoId = null;
                deactivateTimeSettingPanelUI();
            }
            saveSystemDatabase();
            updateGlobalViewPipes(false);
            triggerToastNotification("Category workspace dropped.");
        }

        function activateCategoryInlineRename(categoryId, textDomNode) {
            const targetArray = getCurrentCategoriesArray();
            const cat = targetArray.find(c => c.id === categoryId);
            if (!cat) return;

            const input = document.createElement("input");
            input.type = "text";
            input.className = "inline-edit-input";
            input.value = cat.name;
            textDomNode.replaceWith(input);
            input.focus();

            const saveAction = () => {
                const updatedTitle = input.value.trim();
                if (!updatedTitle) {
                    triggerToastNotification("Title space cannot map empty parameters.", true); // Red Alert
                    renderSidebarCategoriesPanel();
                    return;
                }
                cat.name = updatedTitle;
                saveSystemDatabase();
                updateGlobalViewPipes(false);
            };

            input.addEventListener("keydown", (e) => {
                if (e.key === "Enter") { SFX.softClick(); saveAction(); }
                if (e.key === "Escape") { SFX.softClick(); renderSidebarCategoriesPanel(); }
            });
            input.addEventListener("blur", saveAction);
        }

        function renderTasksWorkspaceArea() {
            const container = document.getElementById("todoRowsContainer");
            container.innerHTML = "";
            const targetArray = getCurrentCategoriesArray();
            const cat = targetArray.find(c => c.id === activeCategoryId);
            const taskSectionEl = document.getElementById("taskMainCardSection");
            const isPastMonth = isMonthBeforeRealToday(selectedYear, selectedMonthIdx);

            if (taskSectionEl) {
                taskSectionEl.classList.toggle("locked-faded", isPastMonth);
            }

            if (!cat) {
                container.innerHTML = `
                    <p style="color: var(--text-muted); text-align: center; padding: 30px 10px; font-size:0.85rem;">
                        <i class="fa-solid fa-arrow-pointer" style="display:block; font-size:1.3rem; margin-bottom:8px; opacity:0.4;"></i>
                        Select or create a category space layout to manage specific goal tracks.
                    </p>`;
                return;
            }
            if (!cat.todos || cat.todos.length === 0) {
                container.innerHTML = `
                    <p style="color: var(--text-muted); text-align: center; padding: 30px 10px; font-size:0.85rem;">
                        <i class="fa-solid fa-circle-question" style="display:block; font-size:1.3rem; margin-bottom:8px; opacity:0.4;"></i>
                        No active goals mapped inside this container workspace yet.
                    </p>`;
                return;
            }
            cat.todos.forEach(todo => {
                const row = document.createElement("div");
                row.className = `todo-row ${currentlyEditingTodoId === todo.id ? 'editing-time' : ''}`;
                row.setAttribute("id", `dom_todo_${todo.id}`);

                const info = document.createElement("div");
                info.className = "todo-info";

                const check = document.createElement("input");
                check.type = "checkbox";
                todo.completionDays = Array.isArray(todo.completionDays) ? todo.completionDays : [];
                const isTodayView = isViewingCurrentRealMonth();
                const realTodayDay = getRealTodayInfo().day;
                check.checked = isTodayView
                    ? todo.completionDays.includes(realTodayDay)
                    : todo.completionDays.length > 0;
                check.addEventListener("change", () => {
                    SFX.softClick();
                    todo.completionDays = todo.completionDays || [];
                    if (isTodayView) {
                        const pos = todo.completionDays.indexOf(realTodayDay);
                        if (check.checked) {
                            if (pos === -1) todo.completionDays.push(realTodayDay);
                        } else if (pos !== -1) {
                            todo.completionDays.splice(pos, 1);
                        }
                        todo.completionDays.sort((a, b) => a - b);
                    } else {
                        // Viewing a month other than the real current month: no
                        // single "today" exists in that context, so fall back to a
                        // simple on/off marker (kept for backward compatibility).
                        if (check.checked) {
                            if (todo.completionDays.length === 0) {
                                todo.completionDays.push(1);
                            }
                        } else {
                            todo.completionDays = [];
                        }
                    }
                    todo.completed = todo.completionDays.length > 0;
                    todo.completionDate = todo.completed ? todo.completionDays[0] : null;
                    saveSystemDatabase();
                    updateGlobalViewPipes(false);
                });

                const textSpan = document.createElement("span");
                textSpan.className = "todo-name-full";
                textSpan.title = todo.name;
                if (todo.completed) {
                    textSpan.style.textDecoration = "line-through";
                    textSpan.style.opacity = "0.4";
                }
                textSpan.textContent = todo.name;

                info.appendChild(check);
                info.appendChild(textSpan);
                row.appendChild(info);

                const metaBox = document.createElement("div");
                metaBox.className = "todo-meta-row";

                if (todo.startTime) {
                    const pill = document.createElement("span");
                    pill.className = "todo-time-pill";
                    pill.style.fontSize = "0.7rem";
                    pill.style.background = "rgba(140, 82, 255, 0.08)";
                    pill.style.color = "var(--primary-purple-light)";
                    pill.style.padding = "3px 8px";
                    pill.style.borderRadius = "4px";
                    pill.style.fontWeight = "600";
                    pill.textContent = `${todo.startTime} - ${todo.endTime || '10:00 AM'}`;
                    metaBox.appendChild(pill);
                } else {
                    // Keeps the actions pinned to the right even when there's
                    // no time pill to balance the row.
                    metaBox.appendChild(document.createElement("span"));
                }

                const rowActionsUnited = document.createElement("div");
                rowActionsUnited.className = "actions-united";

                const taskEditIco = document.createElement("i");
                taskEditIco.className = "fa-solid fa-i-cursor";
                taskEditIco.addEventListener("click", () => {
                    SFX.softClick();
                    activateTodoInlineRename(todo, textSpan);
                });

                const taskTimeIco = document.createElement("i");
                taskTimeIco.className = "fa-solid fa-hourglass-half";
                taskTimeIco.title = "Configure framework bounds timing for this task";
                if (currentlyEditingTodoId === todo.id) {
                    taskTimeIco.style.color = "var(--primary-purple-light)";
                    taskTimeIco.style.background = "rgba(255,255,255,0.08)";
                }
                taskTimeIco.addEventListener("click", () => {
                    SFX.softClick();
                    activateTimeSettingPanelForTodoInstance(todo);
                });

                const taskDeleteIco = document.createElement("i");
                taskDeleteIco.className = "fa-solid fa-rectangle-xmark";
                taskDeleteIco.style.color = "var(--accent-pink)";
                taskDeleteIco.addEventListener("click", (event) => {
                    event.stopPropagation();
                    executeTodoDeletionSequence(cat, todo.id);
                });

                rowActionsUnited.appendChild(taskEditIco);
                rowActionsUnited.appendChild(taskTimeIco);
                rowActionsUnited.appendChild(taskDeleteIco);
                metaBox.appendChild(rowActionsUnited);
                row.appendChild(metaBox);
                container.appendChild(row);
            });
        }

        function executeTodoDeletionSequence(cat, todoId) {
            SFX.delete();
            const domNode = document.getElementById(`dom_todo_${todoId}`);
            if (domNode) {
                domNode.classList.add("pop-out");
                domNode.addEventListener("animationend", () => {
                    finalizeTodoDeletion(cat, todoId);
                }, { once: true });
            } else {
                finalizeTodoDeletion(cat, todoId);
            }
        }

        function finalizeTodoDeletion(cat, todoId) {
            if (currentlyEditingTodoId === todoId) {
                currentlyEditingTodoId = null;
                deactivateTimeSettingPanelUI();
            }
            cat.todos = cat.todos.filter(t => t.id !== todoId);
            saveSystemDatabase();
            updateGlobalViewPipes(false);
            triggerToastNotification("Task instance deleted.");
        }

        function activateTodoInlineRename(todo, textDomNode) {
            const input = document.createElement("input");
            input.type = "text";
            input.className = "inline-edit-input";
            input.value = todo.name;
            input.style.maxWidth = "220px";
            textDomNode.replaceWith(input);
            input.focus();
            input.select();

            const saveAction = () => {
                const updatedTitle = input.value.trim();
                if (!updatedTitle) {
                    triggerToastNotification("Task name parameters cannot be blank.", true); // Red Alert
                    updateGlobalViewPipes(false);
                    return;
                }
                todo.name = updatedTitle;
                saveSystemDatabase();
                updateGlobalViewPipes(false);
            };

            input.addEventListener("keydown", (e) => {
                if (e.key === "Enter") { SFX.softClick(); saveAction(); }
                if (e.key === "Escape") { SFX.softClick(); updateGlobalViewPipes(false); }
            });
            input.addEventListener("blur", saveAction);
        }

        function activateTimeSettingPanelForTodoInstance(todo) {
            currentlyEditingTodoId = todo.id;
            const panel = document.getElementById("alarmUISectionBlock");
            panel.classList.remove("locked-faded");

            document.getElementById("targetTaskLockIndicator").innerHTML = `
                Currently modifying: <span style="color:var(--primary-purple-light); font-weight:700;">${todo.name}</span>
            `;

            let startHH = "09", startMM = "00", startAMPM = "AM";
            if (todo.startTime) {
                const match = todo.startTime.match(/^(\d+):(\d+)\s+(AM|PM)$/i);
                if (match) {
                    startHH = match[1];
                    startMM = match[2];
                    startAMPM = match[3].toUpperCase();
                }
            }
            document.getElementById("alarmStartHH").value = startHH;
            document.getElementById("alarmStartMM").value = startMM;
            document.getElementById("alarmStartAMPM").value = startAMPM;

            let endHH = "10", endMM = "00", endAMPM = "AM";
            if (todo.endTime) {
                const match = todo.endTime.match(/^(\d+):(\d+)\s+(AM|PM)$/i);
                if (match) {
                    endHH = match[1];
                    endMM = match[2];
                    endAMPM = match[3].toUpperCase();
                }
            }
            document.getElementById("alarmEndHH").value = endHH;
            document.getElementById("alarmEndMM").value = endMM;
            document.getElementById("alarmEndAMPM").value = endAMPM;

            renderTasksWorkspaceArea();
        }

        function deactivateTimeSettingPanelUI() {
            currentlyEditingTodoId = null;
            const panel = document.getElementById("alarmUISectionBlock");
            panel.classList.add("locked-faded");
            document.getElementById("targetTaskLockIndicator").innerHTML = `
                To unlock, click this <i class="fa-solid fa-hourglass-half"></i> icon of a specific task's row.
            `;
        }

        function renderProgressMatrixCalendarBoard() {
            const totalDaysInMonth = getDaysInMonthForContext(selectedYear, selectedMonthIdx);
            const headerRow = document.getElementById("matrixHeaderRow");
            const bodyContainer = document.getElementById("matrixBodyContainer");

            headerRow.innerHTML = "<th>Tracked Goal</th>";
            for (let day = 1; day <= totalDaysInMonth; day++) {
                const th = document.createElement("th");
                th.textContent = day;
                th.dataset.day = day;
                headerRow.appendChild(th);
            }

            bodyContainer.innerHTML = "";
            const targetArray = getCurrentCategoriesArray();
            const cat = targetArray.find(c => c.id === activeCategoryId);
            if (!cat || !cat.todos || cat.todos.length === 0) {
                bodyContainer.innerHTML = `
                    <tr>
                        <td colspan="${totalDaysInMonth + 1}" style="padding:25px; text-align:center; color:var(--text-muted); font-style:italic;">
                            <i class="fa-solid fa-folder-minus"></i> No tracking matrix records found for display.
                        </td>
                    </tr>`;
                positionMatrixToCurrentDateColumn();
                return;
            }

            cat.todos.forEach(todo => {
                const tr = document.createElement("tr");
                const labelCell = document.createElement("td");
                const labelDiv = document.createElement("div");
                labelDiv.className = "todo-text-capped";
                labelDiv.style.fontWeight = "600";
                labelDiv.textContent = todo.name;
                labelDiv.title = todo.name;
                labelCell.appendChild(labelDiv);
                tr.appendChild(labelCell);

                for (let day = 1; day <= totalDaysInMonth; day++) {
                    const td = document.createElement("td");
                    const hasDay = Array.isArray(todo.completionDays) && todo.completionDays.includes(day);
                    const isPastDay = isDateBeforeRealToday(selectedYear, selectedMonthIdx, day);

                    if (hasDay) {
                        td.innerHTML = `<i class="fa-solid fa-circle-check matrix-cell-check"></i>`;
                        td.style.background = "rgba(36, 180, 126, 0.05)";
                    } else if (isPastDay) {
                        td.innerHTML = `<i class="fa-solid fa-circle-xmark matrix-cell-cross"></i>`;
                        td.style.background = "rgba(255, 94, 168, 0.05)";
                    } else {
                        td.innerHTML = `<i class="fa-solid fa-minus" style="opacity:0.15; font-size:0.7rem;"></i>`;
                    }

                    if (isPastDay) {
                        td.style.cursor = "not-allowed";
                        td.addEventListener("click", () => {
                            triggerToastNotification("This date has already passed and can no longer be edited.", true);
                        });
                    } else {
                        td.style.cursor = "pointer";
                        td.addEventListener("click", () => {
                            SFX.softClick();
                            todo.completionDays = todo.completionDays || [];
                            const pos = todo.completionDays.indexOf(day);
                            if (pos !== -1) {
                                todo.completionDays.splice(pos, 1);
                            } else {
                                todo.completionDays.push(day);
                            }
                            todo.completionDays.sort((a, b) => a - b);
                            todo.completed = todo.completionDays.length > 0;
                            todo.completionDate = todo.completed ? todo.completionDays[0] : null;

                            saveSystemDatabase();
                            updateGlobalViewPipes(false);
                        });
                    }

                    tr.appendChild(td);
                }
                bodyContainer.appendChild(tr);
            });

            positionMatrixToCurrentDateColumn();
        }

        // Scrolls the matrix horizontally so today's date column sits right
        // next to the sticky "Tracked Goal" column, instead of opening on
        // date 1. Purely a scroll-position adjustment — no highlight/color
        // is applied to the column.
        function positionMatrixToCurrentDateColumn() {
            if (!isViewingCurrentRealMonth()) return;
            const scrollContainer = document.querySelector(".matrix-table-container");
            const headerRow = document.getElementById("matrixHeaderRow");
            if (!scrollContainer || !headerRow) return;

            const realTodayDayNum = getRealTodayInfo().day;
            const todayHeaderCell = headerRow.querySelector(`th[data-day="${realTodayDayNum}"]`);
            const stickyLabelCell = headerRow.querySelector("th:first-child");
            if (!todayHeaderCell || !stickyLabelCell) return;

            requestAnimationFrame(() => {
                const targetScrollLeft = todayHeaderCell.offsetLeft - stickyLabelCell.offsetWidth;
                scrollContainer.scrollLeft = Math.max(0, targetScrollLeft);
            });
        }

        function rebuildAnalyticsVisualGraphs() {
            const totalDaysInMonth = getDaysInMonthForContext(selectedYear, selectedMonthIdx);
            const targetArray = getCurrentCategoriesArray();
            const cat = targetArray.find(c => c.id === activeCategoryId);

            let totalTasksCount = 0;
            let completedTasksCount = 0;
            let lineGraphDailyBuckets = {};

            for (let d = 1; d <= totalDaysInMonth; d++) {
                lineGraphDailyBuckets[d] = 0;
            }

            if (cat && Array.isArray(cat.todos)) {
                totalTasksCount = cat.todos.length;
                cat.todos.forEach(t => {
                    if (Array.isArray(t.completionDays) && t.completionDays.length > 0) {
                        completedTasksCount++;
                        t.completionDays.forEach(day => {
                            if (lineGraphDailyBuckets[day] !== undefined) {
                                lineGraphDailyBuckets[day]++;
                            }
                        });
                    }
                });
            }

            let incompleteTasksCount = totalTasksCount - completedTasksCount;
            if (totalTasksCount === 0) incompleteTasksCount = 1;

            const themeMode = document.documentElement.getAttribute("data-theme") || "pro-glow";
            let primaryAccentColorHex = "#8c52ff";
            let secondaryAccentColorHex = "#ff5ea8";
            let fontLabelColorHex = "#88888d";
            let pieChartBgHex = "#1f1f23";

            if (themeMode === "claude") {
                primaryAccentColorHex = "#D97757";
                secondaryAccentColorHex = "#A13E22";
                fontLabelColorHex = "#83807A";
                pieChartBgHex = "#F1EEE5";
            }

            const pieCtx = document.getElementById("pieChartCanvas").getContext("2d");
            if (pieChartObj) pieChartObj.destroy();

            const pieCanvasEl = document.getElementById("pieChartCanvas");
            const completedSliceGradient = pieCtx.createLinearGradient(0, 0, pieCanvasEl.width || 200, pieCanvasEl.height || 200);
            completedSliceGradient.addColorStop(0, primaryAccentColorHex);
            completedSliceGradient.addColorStop(1, secondaryAccentColorHex);

            pieChartObj = new Chart(pieCtx, {
                type: 'doughnut',
                data: {
                    labels: totalTasksCount > 0 ? ['Completed Series', 'Pending Iterations'] : ['No targets active'],
                    datasets: [{
                        data: totalTasksCount > 0 ? [completedTasksCount, incompleteTasksCount] : [0, 1],
                        backgroundColor: totalTasksCount > 0 ? [completedSliceGradient, pieChartBgHex] : [pieChartBgHex],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: fontLabelColorHex, font: { family: 'Poppins', size: 11 } }
                        }
                    },
                    cutout: '72%'
                }
            });

            // LINE GRAPH IMPLEMENTATION WITH CONDITION BASED GRADIENTS
            const lineCtx = document.getElementById("lineChartCanvas").getContext("2d");
            if (lineChartObj) lineChartObj.destroy();

            const lineCanvasEl = document.getElementById("lineChartCanvas");
            // Dynamic Line Gradient Generation matching the chosen theme
            const areaFillGradientObj = lineCtx.createLinearGradient(0, 0, 0, lineCanvasEl.height || 220);
            if (themeMode === "claude") {
                areaFillGradientObj.addColorStop(0, 'rgba(217, 119, 87, 0.4)');
                areaFillGradientObj.addColorStop(1, 'rgba(217, 119, 87, 0.0)');
            } else {
                areaFillGradientObj.addColorStop(0, 'rgba(140, 82, 255, 0.35)');
                areaFillGradientObj.addColorStop(1, 'rgba(255, 94, 168, 0.0)');
            }

            let xAxisDaysLabels = [];
            let lineChartYDataPoints = [];
            for (let day = 1; day <= totalDaysInMonth; day++) {
                xAxisDaysLabels.push(`${day}`);
                lineChartYDataPoints.push(lineGraphDailyBuckets[day]);
            }

            lineChartObj = new Chart(lineCtx, {
                type: 'line',
                data: {
                    labels: xAxisDaysLabels,
                    datasets: [{
                        label: 'Tasks Volume',
                        data: lineChartYDataPoints,
                        borderColor: primaryAccentColorHex,
                        backgroundColor: 'rgba(140, 82, 255, 0.04)',
                        borderWidth: 3,
                        tension: 0.38,
                        pointBackgroundColor: secondaryAccentColorHex,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        fill: true,
                        backgroundColor: function (context) {
                            const chart = context.chart;
                            const { ctx, chartArea } = chart;

                            if (!chartArea) return null;

                            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                            if (themeMode === "claude") {
                                gradient.addColorStop(0, 'rgba(217, 119, 87, 0.4)');
                                gradient.addColorStop(1, 'rgba(217, 119, 87, 0.0)');
                            } else {
                                gradient.addColorStop(0, 'rgba(140, 82, 255, 0.35)');
                                gradient.addColorStop(1, 'rgba(255, 94, 168, 0.0)');
                            }
                            return gradient;
                        }
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: { duration: 750, easing: 'easeInOutCubic' },
                    scales: {
                        x: {
                            grid: { color: 'rgba(128,128,128,0.08)' },
                            ticks: { color: fontLabelColorHex, font: { size: 10, weight: '600' }, autoSkip: false }
                        },
                        y: {
                            grid: { color: 'rgba(128,128,128,0.08)' },
                            beginAtZero: true,
                            ticks: { color: fontLabelColorHex, stepSize: 1, font: { size: 10 } }
                        }
                    },
                    plugins: { legend: { display: false } }
                }
            });
        }

        function activateMonthInlineRename() {
            const labelContainerBox = document.getElementById("monthLabelContainer");
            if (!labelContainerBox) return;

            const currentAlteredName = getCurrentAlteredMonthName();
            const input = document.createElement("input");
            input.type = "text";
            input.className = "inline-edit-input month-inline-edit-input";
            input.value = currentAlteredName || MONTHS_NAMES[selectedMonthIdx];
            input.placeholder = "Month name";
            labelContainerBox.replaceChildren(input);
            input.focus();
            input.select();

            const saveMonthNameAction = () => {
                const val = input.value.trim();
                setCurrentAlteredMonthName(val === MONTHS_NAMES[selectedMonthIdx] ? "" : val);
                saveSystemDatabase();
                updateGlobalViewPipes(false);
            };

            input.addEventListener("keydown", (e) => {
                if (e.key === "Enter") { SFX.softClick(); saveMonthNameAction(); }
                if (e.key === "Escape") { SFX.softClick(); updateGlobalViewPipes(false); }
            });
            input.addEventListener("blur", saveMonthNameAction);
        }

        function updateGlobalViewPipes(shouldAnimateWorkspace = false) {
            const targetArray = getCurrentCategoriesArray();
            if (activeCategoryId === null && targetArray.length > 0) {
                activeCategoryId = targetArray[0].id;
            }

            const currentCatInstance = targetArray.find(c => c.id === activeCategoryId);
            const headingNode = document.getElementById("activeCategoryHeading");
            if (currentCatInstance) {
                headingNode.innerHTML = `<i class="fa-solid fa-folder-open" style="color:var(--primary-purple-light);"></i> ${currentCatInstance.name}`;
            } else {
                headingNode.innerHTML = `<i class="fa-solid fa-folder-open" style="color:var(--text-muted);"></i> Isolation Node Active`;
            }

            const realMonthLabelTextStr = MONTHS_NAMES[selectedMonthIdx];
            const changedOverrideNameStr = getCurrentAlteredMonthName();
            const labelContainerBox = document.getElementById("monthLabelContainer");

            if (changedOverrideNameStr) {
                labelContainerBox.innerHTML = `
                    <div class="month-pill-badge">${realMonthLabelTextStr}</div>
                    <div style="opacity:0.5; font-size:0.8rem; color:var(--text-muted); font-weight:700;">-</div>
                    <div class="month-alias-text">${changedOverrideNameStr}</div>
                    <i class="fa-solid fa-pen-to-square" style="font-size:0.75rem; opacity:0.4; margin-left:4px;"></i>
                `;
            } else {
                labelContainerBox.innerHTML = `
                    <div class="month-title-main" style="text-transform: uppercase;">
                        ${realMonthLabelTextStr}
                        <i class="fa-solid fa-pen-to-square" style="font-size:0.75rem; opacity:0.5;"></i>
                    </div>
                `;
            }

            document.getElementById("manualYearInput").value = selectedYear;

            if (shouldAnimateWorkspace) {
                triggerRightWorkspaceAnimation();
            }

            renderSidebarCategoriesPanel();
            renderTasksWorkspaceArea();
            renderProgressMatrixCalendarBoard();
            rebuildAnalyticsVisualGraphs();

            updateActiveWorkspaceTaskCounter();
            updateProgressMatrixTitleBounds();
        }

        function attachAlarmLimitEnforcer(inputId, maxLimitVal) {
            const inputElement = document.getElementById(inputId);
            inputElement.addEventListener("input", (e) => {
                let currentParsedVal = parseInt(e.target.value);
                if (currentParsedVal > maxLimitVal) {
                    e.target.value = maxLimitVal;
                }
            });
            inputElement.addEventListener("blur", (e) => {
                if (!e.target.value || parseInt(e.target.value) < 0) {
                    e.target.value = "00";
                } else if (e.target.value.length === 1) {
                    e.target.value = "0" + e.target.value;
                }
            });
        }

        // 1. Dynamic Countdown Timer & Live Real-World Date Handler
        function startLiveHeaderMetricsTracker() {
            setInterval(() => {
                const now = new Date();

                // Formating the real current date (e.g., "Oct 24, 2026")
                const options = { year: 'numeric', month: 'short', day: 'numeric' };
                const formattedDate = now.toLocaleDateString('en-US', options);

                const dateElement = document.getElementById("liveCurrentDateDisplay");
                if (dateElement) {
                    dateElement.textContent = formattedDate;
                }

                // Calculate time remaining until 00:00 (midnight tonight)
                const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
                const diffMs = midnight.getTime() - now.getTime();

                const hours = Math.floor(diffMs / (1000 * 60 * 60));
                const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

                // Format hours, minutes, and seconds to always display 2 digits
                const pad = (num) => String(num).padStart(2, '0');

                const countdownElement = document.getElementById("liveCountdownTimeDisplay");
                if (countdownElement) {
                    countdownElement.textContent = `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s remaining`;
                }
            }, 1000);
        }

        // 2. Task Completion Ratio Counter Updater
        function updateActiveWorkspaceTaskCounter() {
            const targetArray = getCurrentCategoriesArray();
            const cat = targetArray.find(c => c.id === activeCategoryId);
            const counterElement = document.getElementById("workspaceTaskStatsCounter");

            if (!counterElement) return;

            if (!cat || !cat.todos || cat.todos.length === 0) {
                counterElement.textContent = "0/0";
                return;
            }

            const totalTasks = cat.todos.length;
            let completedTasks = 0;

            // Evaluates checks matching the current configured core pipeline view
            const isTodayView = isViewingCurrentRealMonth();
            const realTodayDay = getRealTodayInfo().day;

            cat.todos.forEach(todo => {
                todo.completionDays = Array.isArray(todo.completionDays) ? todo.completionDays : [];
                if (isTodayView) {
                    if (todo.completionDays.includes(realTodayDay)) {
                        completedTasks++;
                    }
                } else {
                    if (todo.completionDays.length > 0) {
                        completedTasks++;
                    }
                }
            });

            counterElement.textContent = `${completedTasks}/${totalTasks}`;
        }

        // 3. Dynamic Matrix Calendar Header String Refiner
        function updateProgressMatrixTitleBounds() {
            const totalDaysInMonth = getDaysInMonthForContext(selectedYear, selectedMonthIdx);
            const titleElement = document.getElementById("matrixCalendarTitleHeading");

            if (titleElement) {
                titleElement.innerHTML = `<i class="fa-solid fa-calendar-days"></i> Monthly Progress Matrix Calendar (1 - ${totalDaysInMonth})`;
            }
        }

        window.addEventListener("DOMContentLoaded", () => {
            loadSystemDatabase();
            const targetArray = getCurrentCategoriesArray();
            if (targetArray.length > 0) activeCategoryId = targetArray[0].id;

            assignKeyboardEnterTrigger("categoryInput", "addCategoryBtn");
            assignKeyboardEnterTrigger("todoTaskInput", "addTodoBtn");

            attachAlarmLimitEnforcer("alarmStartHH", 24);
            attachAlarmLimitEnforcer("alarmStartMM", 60);
            attachAlarmLimitEnforcer("alarmEndHH", 24);
            attachAlarmLimitEnforcer("alarmEndMM", 60);

            document.getElementById("saveAlarmConfigBtn").addEventListener("click", () => {
                if (currentlyEditingTodoId === null) {
                    triggerToastNotification("No operational active task targets selected.", true); // Red Alert
                    return;
                }
                const targetArray = getCurrentCategoriesArray();
                const cat = targetArray.find(c => c.id === activeCategoryId);
                if (!cat || !cat.todos) return;

                const activeTodo = cat.todos.find(t => t.id === currentlyEditingTodoId);
                if (!activeTodo) return;

                const shh = document.getElementById("alarmStartHH").value;
                const smm = document.getElementById("alarmStartMM").value;
                const sampm = document.getElementById("alarmStartAMPM").value;
                const ehh = document.getElementById("alarmEndHH").value;
                const emm = document.getElementById("alarmEndMM").value;
                const eampm = document.getElementById("alarmEndAMPM").value;

                activeTodo.startTime = `${shh}:${smm} ${sampm}`;
                activeTodo.endTime = `${ehh}:${emm} ${eampm}`;

                saveSystemDatabase();
                deactivateTimeSettingPanelUI();
                updateGlobalViewPipes(false);
                SFX.softClick();
                triggerToastNotification("Timing framework constraint applied successfully.");
            });

            document.getElementById("addCategoryBtn").addEventListener("click", () => {
                if (isMonthBeforeRealToday(selectedYear, selectedMonthIdx)) {
                    triggerToastNotification("This month has already passed, so categories can no longer be added or changed.", true);
                    return;
                }
                const inp = document.getElementById("categoryInput");
                const titleVal = inp.value.trim();
                if (!titleVal) {
                    triggerToastNotification("Category title space cannot contain empty strings.", true); // Red Alert + Error sound
                    return;
                }
                SFX.click(); // Standard click only for add buttons
                const targetArray = getCurrentCategoriesArray();
                const generatedId = "cat_" + Date.now().toString(36);
                targetArray.push({
                    id: generatedId,
                    name: titleVal,
                    collapsed: false,
                    todos: []
                });
                saveSystemDatabase();
                inp.value = "";
                activeCategoryId = generatedId;
                currentlyEditingTodoId = null;
                deactivateTimeSettingPanelUI();
                updateGlobalViewPipes(false);
                triggerToastNotification("Tracking category context space deployed.");
            });

            document.getElementById("addTodoBtn").addEventListener("click", () => {
                if (isMonthBeforeRealToday(selectedYear, selectedMonthIdx)) {
                    triggerToastNotification("This month has already passed, so new tasks can no longer be added to it.", true);
                    return;
                }
                const titleInp = document.getElementById("todoTaskInput");
                const titleVal = titleInp.value.trim();
                if (!titleVal) {
                    triggerToastNotification("Task records require title details.", true); // Red Alert + Error sound
                    return;
                }
                const targetArray = getCurrentCategoriesArray();
                const cat = targetArray.find(c => c.id === activeCategoryId);
                if (!cat) {
                    triggerToastNotification("Select or generate a context category space first.", true); // Red Alert + Error sound
                    return;
                }
                SFX.click(); // Standard click only for add buttons
                cat.todos = cat.todos || [];
                cat.todos.push({
                    id: "todo_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 5),
                    name: titleVal,
                    startTime: "09:00 AM",
                    endTime: "10:00 AM",
                    completed: false,
                    completionDate: null,
                    completionDays: []
                });
                saveSystemDatabase();
                titleInp.value = "";
                updateGlobalViewPipes(false);
                triggerToastNotification("Task instance configured successfully.");
            });

            document.getElementById("monthBoxContainer").addEventListener("click", (event) => {
                if (event.target.closest("input")) return;
                SFX.softClick();
                activateMonthInlineRename();
            });

            document.getElementById("manualYearInput").addEventListener("change", (e) => {
                const parseVal = parseInt(e.target.value);
                if (parseVal >= 1900 && parseVal <= 2100) {
                    SFX.softClick();
                    selectedYear = parseVal;
                    activeCategoryId = null;
                    currentlyEditingTodoId = null;
                    deactivateTimeSettingPanelUI();
                    updateGlobalViewPipes(true);
                }
            });

            document.getElementById("prevMonthBtn").addEventListener("click", () => {
                SFX.swipeSfx(); // Month changes play modern subtle swipe sound
                selectedMonthIdx = (selectedMonthIdx === 0) ? 11 : selectedMonthIdx - 1;
                if (selectedMonthIdx === 11) selectedYear--;
                activeCategoryId = null;
                currentlyEditingTodoId = null;
                deactivateTimeSettingPanelUI();
                updateGlobalViewPipes(true);
            });

            document.getElementById("nextMonthBtn").addEventListener("click", () => {
                SFX.swipeSfx(); // Month changes play modern subtle swipe sound
                selectedMonthIdx = (selectedMonthIdx === 11) ? 0 : selectedMonthIdx + 1;
                if (selectedMonthIdx === 0) selectedYear++;
                activeCategoryId = null;
                currentlyEditingTodoId = null;
                deactivateTimeSettingPanelUI();
                updateGlobalViewPipes(true);
            });

            document.getElementById("uncheckAllBtn").addEventListener("click", () => {
                const targetArray = getCurrentCategoriesArray();
                const cat = targetArray.find(c => c.id === activeCategoryId);
                if (!cat || !cat.todos || cat.todos.length === 0) return;
                SFX.delete();
                cat.todos.forEach(todo => {
                    todo.completionDays = [];
                    todo.completed = false;
                    todo.completionDate = null;
                });
                saveSystemDatabase();
                updateGlobalViewPipes(false);
                triggerToastNotification("All completion coordinates reset in current workspace.");
            });

            document.getElementById("downloadLineGraphBtn").addEventListener("click", () => {
                SFX.softClick();
                if (!lineChartObj) return;
                const link = document.createElement("a");
                link.download = `progress-matrix-line-chart-${selectedYear}-${selectedMonthIdx + 1}.png`;
                link.href = lineChartObj.toBase64Image();
                link.click();
                triggerToastNotification("Chart export downloaded.");
            });

            document.getElementById("copyPrevMonthBtn").addEventListener("click", () => {
                SFX.softClick();
                let sourceMonthIdx = selectedMonthIdx - 1;
                let sourceYear = selectedYear;
                if (sourceMonthIdx < 0) {
                    sourceMonthIdx = 11;
                    sourceYear--;
                }
                const sourceKey = `${sourceYear}_${sourceMonthIdx}`;
                const sourceContext = appState[sourceKey];
                if (!sourceContext || !Array.isArray(sourceContext.categories) || sourceContext.categories.length === 0) {
                    triggerToastNotification("No structural context available in the preceding month.", true); // Red Alert
                    return;
                }

                const currentCategoriesArr = getCurrentCategoriesArray();
                let clonedCounter = 0;

                sourceContext.categories.forEach(sourceCat => {
                    const exists = currentCategoriesArr.some(c => c.name.toLowerCase() === sourceCat.name.toLowerCase());
                    if (!exists) {
                        currentCategoriesArr.push({
                            id: "cat_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 5),
                            name: sourceCat.name,
                            collapsed: sourceCat.collapsed || false,
                            todos: []
                        });
                        clonedCounter++;
                    }
                });

                if (clonedCounter > 0) {
                    saveSystemDatabase();
                    activeCategoryId = currentCategoriesArr[currentCategoriesArr.length - 1].id;
                    currentlyEditingTodoId = null;
                    deactivateTimeSettingPanelUI();
                    updateGlobalViewPipes(true);
                    triggerToastNotification(`Cloned ${clonedCounter} structural tracking categories.`);
                } else {
                    triggerToastNotification("All structures from the preceding month already exist.", true); // Red Alert
                }
            });

            document.getElementById("themeToggle").addEventListener("click", () => {
                SFX.softClick();
                const mode = document.documentElement.getAttribute("data-theme") === "pro-glow" ? "claude" : "pro-glow";
                document.documentElement.setAttribute("data-theme", mode);
                rebuildAnalyticsVisualGraphs();
                triggerToastNotification(`Visual workspace theme toggled.`);
            });

            document.getElementById("clearAllDataBtn").addEventListener("click", () => {
                SFX.softClick();
                const confirmed = window.confirm("This will permanently delete all categories, to-dos, and renamed months across every month/year. This cannot be undone. Continue?");
                if (!confirmed) return;

                appState = {};
                saveSystemDatabase();
                activeCategoryId = null;
                currentlyEditingTodoId = null;
                deactivateTimeSettingPanelUI();
                updateGlobalViewPipes(true);
                triggerToastNotification("All stored data has been cleared.");
            });

            document.getElementById("sidebarToggleBtn").addEventListener("click", () => {
                SFX.softClick();
                const sidebarEl = document.getElementById("appSidebar");
                const toggleBtn = document.getElementById("sidebarToggleBtn");
                const mainEl = document.getElementById("rightWorkspaceContainer");
                const isCollapsed = sidebarEl.classList.toggle("sidebar-collapsed");
                toggleBtn.classList.toggle("sidebar-collapsed", isCollapsed);
                // On narrow/mobile screens the sidebar floats as an overlay and
                // never pushes the main content, so it always stays full width.
                const isMobileViewport = window.innerWidth <= 900;
                mainEl.style.marginLeft = (isCollapsed || isMobileViewport) ? "0px" : "340px";
                toggleBtn.querySelector("i").className = isCollapsed ? "fa-solid fa-chevron-right" : "fa-solid fa-chevron-left";
            });

            // On phones/small tablets, start with the sidebar tucked away so the
            // main workspace is fully visible without any manual step.
            if (window.innerWidth <= 900) {
                const sidebarEl = document.getElementById("appSidebar");
                const toggleBtn = document.getElementById("sidebarToggleBtn");
                const mainEl = document.getElementById("rightWorkspaceContainer");
                sidebarEl.classList.add("sidebar-collapsed");
                toggleBtn.classList.add("sidebar-collapsed");
                mainEl.style.marginLeft = "0px";
                toggleBtn.querySelector("i").className = "fa-solid fa-chevron-right";
            }

            startLiveHeaderMetricsTracker();
            updateGlobalViewPipes(true);
            scheduleMidnightAutoRefresh();
        });