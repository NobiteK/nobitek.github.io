const API = "https://worker.nobitek.workers.dev";

// =============================================
//            CLICK SOUND (PC ONLY)
// =============================================

var audio = new Audio("/assets/Others/Click.wav");
audio.preload = "auto";

function isMobileDevice() {
	return (
		/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
			navigator.userAgent,
		) ||
		(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
	);
}

if (!isMobileDevice()) {
	document.addEventListener("click", function () {
		audio.volume = 0.2;
		audio.currentTime = 0;
		audio.play().catch((err) => console.error("Click sound failed:", err));
	});
}

// =============================================
//                   PRELOADER
// =============================================

(function () {
	const overlay = document.getElementById("preloader");
	const form = document.getElementById("lockscreen-login");
	const nameInput = document.getElementById("lockscreen-name");
	const nameKey = "nobitek-user-name";
	if (!overlay || !form || !nameInput) return;
	document.body.style.overflow = "hidden";
	const updateLockClock = () => {
		const now = new Date();
		document.getElementById("lock-time").textContent = now.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
		document.getElementById("lock-date").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
	};
	updateLockClock();
	setInterval(updateLockClock, 1000);
	let savedName = "";
	try { savedName = localStorage.getItem(nameKey) || ""; } catch {}
	if (savedName) window.nobitekUserName = savedName;
	const profileButton = document.getElementById("lockscreen-profile");
	if (savedName) {
		nameInput.value = savedName;
		form.classList.add("has-saved-profile");
		if (profileButton) {
			profileButton.hidden = false;
			profileButton.textContent = savedName;
			profileButton.addEventListener("click", () => unlock(savedName));
		}
	}
	function unlock(name) {
		const cleanName = name.trim().replace(/\s+/g, " ").slice(0, 32);
		if (!cleanName) return;
		try { localStorage.setItem(nameKey, cleanName); } catch {}
		window.nobitekUserName = cleanName;
		form.classList.add("has-saved-profile");
		if (profileButton) {
			profileButton.hidden = false;
			profileButton.textContent = cleanName;
			profileButton.onclick = () => unlock(cleanName);
		}
		const welcome = document.getElementById("start-menu-welcome");
		if (welcome) welcome.textContent = `Welcome, ${cleanName}.`;
		overlay.classList.add("is-unlocking");
		setTimeout(() => { overlay.style.display = "none"; overlay.classList.remove("is-unlocking"); document.body.style.overflow = ""; }, 850);
	}
	window.lockNobitekScreen = () => {
		overlay.style.display = "flex";
		document.body.style.overflow = "hidden";
	};
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		unlock(nameInput.value);
	});
})();

window.addEventListener("pageshow", () => {
	const shutdownScreen = document.getElementById("shutdown-screen");
	if (shutdownScreen) shutdownScreen.classList.remove("is-active");
	document.body.classList.remove("shutting-down");
});

// =============================================
//               WINDOWS MANAGEMENT
// =============================================

document.addEventListener("DOMContentLoaded", function () {
	updateClock();
	setInterval(updateClock, 1000);

	const windows = document.querySelectorAll(".window");
	windows.forEach(makeWindowDraggable);

	const cameraPassword = document.getElementById("camera-password");
	const cameraError = document.getElementById("camera-error");
	const cameraAuth = document.getElementById("camera-auth");
	const cameraContent = document.getElementById("camera-content");

	if (cameraPassword) {
		cameraPassword.addEventListener("keyup", async function (e) {
			if (e.key !== "Enter") return;
			const password = this.value;
			this.value = "";
			let error = "Connection error";
			try {
				const res = await fetch(API + "/camera", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ password, ...getLogMetadata() }),
				});
				if (res.ok) {
					const { cameras } = await res.json();
					cameraAuth.style.display = "none";
					showCameraContent(cameras);
					return;
				}
				if (res.status === 401) error = "Wrong password";
				if (res.status === 429) error = "Too many attempts";
			} catch (err) {
				console.error("Camera request failed:", err);
			}
			cameraError.textContent = error;
			this.classList.add("error");
			setTimeout(() => {
				cameraError.textContent = "";
				this.classList.remove("error");
			}, 2000);
		});
	}

	const contactName = document.getElementById("contact-name");
	if (contactName) {
		let savedName = window.nobitekUserName || "";
		try { savedName ||= localStorage.getItem("nobitek-user-name") || ""; } catch {}
		if (savedName) contactName.value = savedName;
	}
	const contactMessage = document.getElementById("contact-message");
	const contactSendBtn = document.getElementById("contact-send");
	const contactStatus = document.getElementById("contact-status");
	const contactCounter = document.getElementById("contact-counter");

	if (contactMessage && contactCounter) {
		contactMessage.addEventListener("input", () => {
			contactCounter.textContent = `${contactMessage.value.length} / 1000`;
		});
	}

	if (contactSendBtn) {
		contactSendBtn.addEventListener("click", async function () {
			const name = contactName.value.trim();
			const msg = contactMessage.value.trim();

			if (!name || !msg) {
				contactStatus.textContent = "Please fill in both fields.";
				contactStatus.classList.remove("success");
				contactStatus.classList.add("error");
				return;
			}

			contactSendBtn.disabled = true;
			contactStatus.classList.remove("error", "success");
			contactStatus.textContent = "Sending...";
			const sent = await sendM(
				`📨 **New Contact Message**\n${name}: ${msg}`,
			);
			contactSendBtn.disabled = false;
			if (!sent) {
				contactStatus.textContent = "Sending failed, try again.";
				contactStatus.classList.remove("success");
				contactStatus.classList.add("error");
				return;
			}
			contactStatus.textContent = "Message sent!";
			contactStatus.classList.remove("error");
			contactStatus.classList.add("success");
			contactName.value = "";
			contactMessage.value = "";
			if (contactCounter) contactCounter.textContent = "0 / 1000";

			setTimeout(() => {
				contactStatus.textContent = "";
				contactStatus.classList.remove("success");
			}, 3000);
		});

		const contactWindow = document.getElementById("contact-window");
		if (contactWindow) {
			contactWindow
				.querySelector(".close-button")
				.addEventListener("click", () => {
					contactName.value = "";
					contactMessage.value = "";
					if (contactCounter) contactCounter.textContent = "0 / 1000";
					contactStatus.textContent = "";
					contactStatus.classList.remove("error", "success");
				});
		}
	}

	// Buttons on taskbar
	document.querySelectorAll(".taskbar-item").forEach((item) => {
		if (item.dataset.window) {
			item.addEventListener("click", () => {
				const windowId = item.dataset.window;
				const windowElement = document.getElementById(windowId);
				if (windowElement) {
					const taskbarLogs = {
						"camera-window": "📷 **Camera Window**",
						"tts-window": "🗣️ **TTS Window**",
						"setup-window": "🖥️ **My Setup Window**",
						"socials-window": "🔗 **Socials Window**",
						"contact-window": "📨 **Contact Window**",
						"settings-window": "⚙️ **Settings Window**",
					};
					if (
						taskbarLogs[windowId] &&
						!windowElement.classList.contains("show")
					) {
						sendM(taskbarLogs[windowId]);
					}
					toggleWindow(windowElement);
					updateTaskbarItem(item, windowElement);
				}
			});
			item.querySelector(".taskbar-close-button")?.addEventListener(
				"click",
				(event) => {
					event.stopPropagation();
					const windowElement = document.getElementById(item.dataset.window);
					if (windowElement) closeWindow(windowElement);
				},
			);
		}
	});

	const taskbarItems = document.querySelector(".taskbar-items");
	if (taskbarItems) {
		taskbarItems.addEventListener(
			"wheel",
			(event) => {
				if (
					Math.abs(event.deltaY) > Math.abs(event.deltaX) &&
					taskbarItems.scrollWidth > taskbarItems.clientWidth
				) {
					const delta =
						event.deltaMode === WheelEvent.DOM_DELTA_LINE
							? event.deltaY * 40
							: event.deltaMode === WheelEvent.DOM_DELTA_PAGE
								? event.deltaY * taskbarItems.clientWidth
								: event.deltaY;
					taskbarItems.scrollBy({ left: delta, behavior: "smooth" });
					event.preventDefault();
				}
			},
			{ passive: false },
		);
	}

	const showDesktopButton = document.querySelector(".show-desktop-button");
	if (showDesktopButton) {
		showDesktopButton.addEventListener("click", () => {
			sendM("🗗 **Show Desktop**");
			document.querySelectorAll(".window.show").forEach((openWindow) => {
				minimizeWindow(openWindow);
			});
			document.querySelector(".start-menu")?.classList.remove("show");
		});
	}

	// Windows
	document.querySelectorAll(".window").forEach((window) => {
		const minimizeBtn = window.querySelector(".minimize-button");
		const closeBtn = window.querySelector(".close-button");

		if (minimizeBtn) {
			minimizeBtn.addEventListener("click", () => {
				closeWindow(window);
			});
		}

		if (closeBtn) {
			closeBtn.addEventListener("click", () => {
				closeWindow(window);
			});
		}

		window.addEventListener("mousedown", (e) => {
			if (
				!e.target.classList.contains("window-button") &&
				!e.target.classList.contains("minimize-button") &&
				!e.target.classList.contains("close-button") &&
				!e.target.tagName.toLowerCase().includes("input") &&
				!e.target.tagName.toLowerCase().includes("button")
			) {
				focusWindow(window);
			}
		});

		const windowContent = window.querySelector(".window-content");
		if (windowContent) {
			windowContent.addEventListener("mousedown", (e) => {
				if (
					!e.target.tagName.toLowerCase().includes("input") &&
					!e.target.tagName.toLowerCase().includes("button") &&
					!e.target.classList.contains("window-button")
				) {
					focusWindow(window);
				}
			});
		}
	});

	// Start Menu
	const startButton = document.getElementById("start-button");
	const startMenu = document.querySelector(".start-menu");

	if (startButton && startMenu) {
		startButton.addEventListener("click", () => {
			const powerMenu = document.getElementById("power-menu");
			if (powerMenu) {
				powerMenu.hidden = true;
				powerMenu.classList.remove("show");
				powerMenu.querySelector(".power-options").hidden = false;
				powerMenu.querySelector(".power-confirm").hidden = true;
			}
			document.getElementById("start-menu-power")?.setAttribute("aria-expanded", "false");
			startMenu.classList.toggle("show");
		});
		startMenu.querySelector('a[href="/"]')?.addEventListener("click", () => {
			sendM("🏠 **Home Link Clicked**");
		});

		document.addEventListener("click", (e) => {
			if (
				!startButton.contains(e.target) &&
				!startMenu.contains(e.target)
			) {
				startMenu.classList.remove("show");
				const powerMenu = document.getElementById("power-menu");
				if (powerMenu) {
					powerMenu.hidden = true;
					powerMenu.classList.remove("show");
				}
				document.getElementById("start-menu-power")?.setAttribute("aria-expanded", "false");
			}
		});

		const powerButton = document.getElementById("start-menu-power");
		const settingsShortcut = document.getElementById("start-menu-settings-shortcut");
		const powerMenu = document.getElementById("power-menu");
		const shutdownScreen = document.getElementById("shutdown-screen");

		powerButton?.addEventListener("click", (event) => {
			event.stopPropagation();
			powerMenu.hidden = !powerMenu.hidden;
			powerMenu.classList.toggle("show", !powerMenu.hidden);
			powerButton.setAttribute("aria-expanded", String(!powerMenu.hidden));
			sendM(powerMenu.hidden ? "🔌 **Power Menu Closed**" : "🔌 **Power Menu Opened**");
		});
		settingsShortcut?.addEventListener("click", () => {
			startMenu.classList.remove("show");
			openSettingsWindow();
		});
		powerMenu?.addEventListener("click", (event) => {
			const action = event.target.closest("[data-power-action]")?.dataset.powerAction;
			const powerOptions = powerMenu.querySelector(".power-options");
			const powerConfirm = powerMenu.querySelector(".power-confirm");
			if (action === "shutdown") {
				sendM("🚪 **Shut Down Selected**");
				powerOptions.hidden = true;
				powerConfirm.hidden = false;
			} else if (action === "cancel") {
				sendM("🚪 **Shut Down Cancelled**");
				powerConfirm.hidden = true;
				powerOptions.hidden = false;
			} else if (action === "lock") {
				sendM("🔒 **Lock Selected**");
				startMenu.classList.remove("show");
				powerMenu.hidden = true;
				window.lockNobitekScreen?.();
			} else if (action === "confirm") {
				sendM("🚪 **Exit Confirmed**");
				powerMenu.hidden = true;
				startMenu.classList.remove("show");
				shutdownScreen?.classList.add("is-active");
				document.body.classList.add("shutting-down");
				setTimeout(() => window.location.assign("https://www.google.com"), 900);
			}
		});
	}
});

// Draggable windows
function makeWindowDraggable(windowEl) {
	const header = windowEl.querySelector(".window-header");
	let isDragging = false;
	let currentX;
	let currentY;
	let initialX;
	let initialY;

	function dragStart(e) {
		if (
			e.target.classList.contains("window-controls") ||
			e.target.classList.contains("window-button")
		) {
			return;
		}

		focusWindow(windowEl);
		isDragging = true;

		const computedStyle = window.getComputedStyle(windowEl);
		const rect = windowEl.getBoundingClientRect();

		if (
			windowEl.style.transform &&
			windowEl.style.transform.includes("translate")
		) {
			currentX = rect.left;
			currentY = rect.top;
		} else {
			currentX = parseFloat(computedStyle.left) || rect.left;
			currentY = parseFloat(computedStyle.top) || rect.top;
		}

		initialX = e.clientX - currentX;
		initialY = e.clientY - currentY;

		windowEl.style.left = currentX + "px";
		windowEl.style.top = currentY + "px";
		windowEl.style.transform = "none";

		if (e.target === header || header.contains(e.target)) {
			header.classList.add("grabbing");
		}

		e.preventDefault();
		document.addEventListener("pointermove", drag);
		document.addEventListener("pointerup", dragEnd);
		document.addEventListener("pointercancel", dragEnd);
	}

	function drag(e) {
		if (!isDragging) return;

		e.preventDefault();

		currentX = e.clientX - initialX;
		currentY = e.clientY - initialY;

		const windowWidth = windowEl.offsetWidth;
		const windowHeight = windowEl.offsetHeight;
		const maxX = Math.max(0, window.innerWidth - windowWidth);
		const taskbarHeight = document.querySelector(".taskbar")?.offsetHeight ?? 40;
		const maxY = Math.max(
			0,
			window.innerHeight - taskbarHeight - windowHeight,
		);
		const minX = 0;
		const minY = Math.min(24, maxY);

		currentX = Math.min(Math.max(minX, currentX), maxX);
		currentY = Math.min(Math.max(minY, currentY), maxY);

		windowEl.style.left = currentX + "px";
		windowEl.style.top = currentY + "px";
		windowEl.style.transform = "none";
	}

	function dragEnd(e) {
		if (!isDragging) return;

		isDragging = false;
		header.classList.remove("grabbing");
		document.removeEventListener("pointermove", drag);
		document.removeEventListener("pointerup", dragEnd);
		document.removeEventListener("pointercancel", dragEnd);
	}

	header.style.touchAction = "none";
	header.addEventListener("pointerdown", dragStart);
}

const windowCloseTimers = new WeakMap();

function cancelWindowClose(windowElement) {
	const timer = windowCloseTimers.get(windowElement);
	if (timer) {
		clearTimeout(timer);
		windowCloseTimers.delete(windowElement);
	}
	windowElement.classList.remove("closing");
}

function animateWindowClose(windowElement) {
	cancelWindowClose(windowElement);
	if (!windowElement.classList.contains("show")) return;

	windowElement.classList.add("closing");
	syncTaskbarItem(windowElement);
	const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches
		? 1
		: 180;
	const timer = setTimeout(() => {
		if (windowCloseTimers.get(windowElement) !== timer) return;
		windowCloseTimers.delete(windowElement);
		windowElement.classList.remove("show", "closing");
		syncTaskbarItem(windowElement);
	}, duration);
	windowCloseTimers.set(windowElement, timer);
}

function getRandomWindowPosition(windowElement, openWindows) {
	const taskbarHeight = document.querySelector(".taskbar")?.offsetHeight ?? 40;
	const maxLeft = Math.max(0, innerWidth - windowElement.offsetWidth - 24);
	const maxTop = Math.max(
		0,
		innerHeight - taskbarHeight - windowElement.offsetHeight - 24,
	);
	const minLeft = Math.min(24, maxLeft);
	const minTop = Math.min(24, maxTop);
	let bestPosition = { left: minLeft, top: minTop };
	let leastOverlap = Infinity;

	for (let attempt = 0; attempt < 40; attempt++) {
		const left = Math.round(minLeft + Math.random() * (maxLeft - minLeft));
		const top = Math.round(minTop + Math.random() * (maxTop - minTop));
		let overlap = 0;

		openWindows.forEach((openWindow) => {
			const rect = openWindow.getBoundingClientRect();
			const overlapWidth = Math.max(
				0,
				Math.min(left + windowElement.offsetWidth, rect.right) -
					Math.max(left, rect.left),
			);
			const overlapHeight = Math.max(
				0,
				Math.min(top + windowElement.offsetHeight, rect.bottom) -
					Math.max(top, rect.top),
			);
			const titleOverlapHeight = Math.max(
				0,
				Math.min(top + windowElement.offsetHeight, rect.top + 40) -
					Math.max(top, rect.top),
			);

			overlap +=
				overlapWidth * overlapHeight +
				overlapWidth * titleOverlapHeight * 3;
		});

		if (overlap < leastOverlap) {
			leastOverlap = overlap;
			bestPosition = { left, top };
		}
	}

	return bestPosition;
}

function toggleWindow(window) {
	const isMobile = innerWidth <= 767;
	if (window.id === "contact-window") {
		const contactName = document.getElementById("contact-name");
		let savedName = globalThis.nobitekUserName || "";
		try { savedName ||= localStorage.getItem("nobitek-user-name") || ""; } catch {}
		if (contactName && !contactName.value.trim() && savedName) contactName.value = savedName;
	}

	if (window.classList.contains("closing")) {
		cancelWindowClose(window);
		if (isMobile) {
			document.querySelectorAll(".window.show").forEach((openWindow) => {
				if (openWindow !== window) closeWindow(openWindow);
			});
		}
		focusWindow(window);
		syncTaskbarItem(window);
		return;
	}

	if (!window.classList.contains("show")) {
		const openWindows = Array.from(
			document.querySelectorAll(".window.show:not(.closing)"),
		);
		if (isMobile) {
			document.querySelectorAll(".window").forEach((w) => {
				if (w !== window && w.classList.contains("show")) {
					closeWindow(w);
				}
			});
		}

		window.classList.add("show");

		const windowWidth = window.offsetWidth;
		const windowHeight = window.offsetHeight;
		const taskbarHeight = document.querySelector(".taskbar")?.offsetHeight ?? 40;
		window.style.transform = "none";
		if (isMobile) {
			const left = Math.max(0, (innerWidth - windowWidth) / 2);
			const top = Math.max(
				0,
				(innerHeight - taskbarHeight - windowHeight) / 2,
			);
			window.style.left = `${left}px`;
			window.style.top = `${top}px`;
		} else if (window.id === "setup-window") {
			const maxLeft = Math.max(0, innerWidth - windowWidth - 24);
			const maxTop = Math.max(
				0,
				innerHeight - taskbarHeight - windowHeight - 24,
			);
			const minLeft = 0;
			const minTop = Math.min(24, maxTop);
			window.style.left = `${Math.min(
				Math.max(minLeft, (innerWidth - windowWidth) / 2),
				maxLeft,
			)}px`;
			window.style.top = `${Math.min(
				Math.max(minTop, (innerHeight - taskbarHeight - windowHeight) / 2),
				maxTop,
			)}px`;
		} else {
			const position = getRandomWindowPosition(window, openWindows);
			window.style.left = `${position.left}px`;
			window.style.top = `${position.top}px`;
		}

		focusWindow(window);

		syncTaskbarItem(window);
	} else {
		if (parseInt(window.style.zIndex) < getHighestZIndex()) {
			focusWindow(window);
		} else {
			minimizeWindow(window);
		}
		syncTaskbarItem(window);
	}
}

function lockCameras(win) {
	if (win.id !== "camera-window") return;
	win.classList.remove("camera-expanded");
	win.style.width = "";
	win.style.height = "";
	win.style.transition = "";
	document.getElementById("camera-auth").style.display = "flex";
	const content = document.getElementById("camera-content");
	content.style.display = "none";
	content.innerHTML = "";
	document.getElementById("camera-password").value = "";
	document.getElementById("camera-error").textContent = "";
}

function minimizeWindow(window) {
	lockCameras(window);
	animateWindowClose(window);
	syncTaskbarItem(window);
}

function closeWindow(window) {
	lockCameras(window);
	animateWindowClose(window);
	syncTaskbarItem(window);
}

function getHighestZIndex() {
	let highest = 1000;
	document.querySelectorAll(".window").forEach((w) => {
		const zIndex = parseInt(w.style.zIndex) || 1000;
		if (zIndex > highest) {
			highest = zIndex;
		}
	});
	return highest;
}

function focusWindow(window) {
	if (!window.classList.contains("show")) {
		return;
	}

	const highestZ = getHighestZIndex();

	document.querySelectorAll(".window").forEach((w) => {
		if (w !== window) {
			w.style.zIndex = "1000";
		}
	});
	window.style.zIndex = (highestZ + 1).toString();
}

function updateTaskbarItem(item, window) {
	item.classList.toggle(
		"active",
		window.classList.contains("show") && !window.classList.contains("closing"),
	);
}

function syncTaskbarItem(windowElement) {
	let taskbarItem = document.querySelector(
		`[data-window="${windowElement.id}"]`,
	);
	if (windowElement.id === "settings-window") {
		const isOpen =
			windowElement.classList.contains("show") &&
			!windowElement.classList.contains("closing");
		if (!isOpen) {
			taskbarItem?.remove();
			return;
		}
		if (!taskbarItem) {
			const taskbarItems = document.querySelector(".taskbar-items");
			if (!taskbarItems) return;
			taskbarItem = document.createElement("div");
			taskbarItem.className = "taskbar-item";
			taskbarItem.dataset.window = "settings-window";
			taskbarItem.append("Settings");
			const closeButton = document.createElement("button");
			closeButton.className = "taskbar-close-button";
			closeButton.type = "button";
			closeButton.setAttribute("aria-label", "Close Settings");
			closeButton.textContent = "×";
			closeButton.addEventListener("click", (event) => {
				event.stopPropagation();
				closeWindow(windowElement);
			});
			taskbarItem.append(closeButton);
			taskbarItem.addEventListener("click", () => {
				toggleWindow(windowElement);
			});
			taskbarItems.append(taskbarItem);
		}
	}
	if (taskbarItem) updateTaskbarItem(taskbarItem, windowElement);
}

function openSettingsWindow() {
	const settingsWindow = document.getElementById("settings-window");
	if (!settingsWindow) return;
	document.querySelector(".start-menu")?.classList.remove("show");
	sendM("⚙️ **Settings Window**");
	toggleWindow(settingsWindow);
}

function keepOpenWindowsInViewport() {
	if (window.innerWidth <= 767) return;

	const taskbarHeight = document.querySelector(".taskbar")?.offsetHeight ?? 40;
	document.querySelectorAll(".window.show").forEach((openWindow) => {
		const rect = openWindow.getBoundingClientRect();
		if (openWindow.id === "setup-window") {
			openWindow.style.left = `${Math.max(
				0,
				(innerWidth - openWindow.offsetWidth) / 2,
			)}px`;
			openWindow.style.top = `${Math.max(
				0,
				(innerHeight - taskbarHeight - openWindow.offsetHeight) / 2,
			)}px`;
			openWindow.style.transform = "none";
			return;
		}

		const maxLeft = Math.max(0, window.innerWidth - openWindow.offsetWidth);
		const maxTop = Math.max(
			0,
			window.innerHeight - taskbarHeight - openWindow.offsetHeight,
		);
		const minLeft = 0;
		const minTop = Math.min(24, maxTop);

		openWindow.style.transform = "none";
		openWindow.style.left = `${Math.min(Math.max(minLeft, rect.left), maxLeft)}px`;
		openWindow.style.top = `${Math.min(Math.max(minTop, rect.top), maxTop)}px`;
	});
}

window.addEventListener("resize", keepOpenWindowsInViewport);

// =============================================
//                 CAMERA BUTTON
// =============================================

function showCameraContent(cameras) {
	const cameraContent = document.getElementById("camera-content");
	if (cameraContent) {
		const cameraWindow = document.getElementById("camera-window");
		const startWidth = cameraWindow?.offsetWidth ?? 0;
		const startHeight = cameraWindow?.offsetHeight ?? 0;
		const startLeft = cameraWindow?.offsetLeft ?? 0;
		const startTop = cameraWindow?.offsetTop ?? 0;
		const cameraGrid = document.createElement("div");
		cameraGrid.className = "camera-grid";

		cameras.forEach((camera) => {
			const item = document.createElement("div");
			item.className = "camera-item";

			const header = document.createElement("div");
			header.className = "camera-header";
			header.textContent = camera.header;

			const element = document.createElement(camera.type);
			element.id = camera.id;
			element.src = camera.src;
			if (camera.type === "img") element.dataset.src = camera.src;

			if (camera.type === "iframe") {
				for (const [key, value] of Object.entries(camera.attributes || {})) {
					element[key] = value;
				}
			} else if (camera.type === "img") {
				element.title = "Refreshed every 1 minute";
				element.alt = "";
			}

			item.appendChild(header);
			item.appendChild(element);
			cameraGrid.appendChild(item);
		});

		cameraContent.innerHTML = "";
		cameraContent.appendChild(cameraGrid);
		cameraContent.style.display = "block";
		cameraWindow?.classList.add("camera-expanded");

		if (cameraWindow && innerWidth > 767) {
			const taskbarHeight =
				document.querySelector(".taskbar")?.offsetHeight ?? 40;
			cameraWindow.style.transition = "none";
			cameraWindow.style.width = "";
			cameraWindow.style.height = "auto";

			const targetWidth = cameraWindow.offsetWidth;
			const maxHeight = Math.max(
				startHeight,
				innerHeight - taskbarHeight - 48,
			);
			const targetHeight = Math.min(cameraWindow.scrollHeight, maxHeight);
			const maxLeft = Math.max(0, innerWidth - targetWidth - 24);
			const minLeft = 0;
			const targetLeft = Math.min(
				Math.max(minLeft, Math.round(startLeft + (startWidth - targetWidth) / 2)),
				maxLeft,
			);
			const maxTop = Math.max(0, innerHeight - taskbarHeight - targetHeight - 24);
			const minTop = Math.min(24, maxTop);
			const targetTop = Math.min(Math.max(minTop, startTop), maxTop);

			cameraWindow.style.width = `${startWidth}px`;
			cameraWindow.style.height = `${startHeight}px`;
			cameraWindow.style.left = `${startLeft}px`;
			cameraWindow.style.top = `${startTop}px`;
			cameraWindow.offsetHeight;
			cameraWindow.style.transition =
				"width 320ms cubic-bezier(0.2, 0.8, 0.2, 1), height 320ms cubic-bezier(0.2, 0.8, 0.2, 1), left 320ms cubic-bezier(0.2, 0.8, 0.2, 1), top 320ms cubic-bezier(0.2, 0.8, 0.2, 1)";

			requestAnimationFrame(() => {
				if (!cameraWindow.classList.contains("camera-expanded")) return;
				cameraWindow.style.width = `${targetWidth}px`;
				cameraWindow.style.height = `${targetHeight}px`;
				cameraWindow.style.left = `${targetLeft}px`;
				cameraWindow.style.top = `${targetTop}px`;

				const onTransitionEnd = (event) => {
					if (
						event.target === cameraWindow &&
						event.propertyName === "height"
					) {
						cameraWindow.removeEventListener("transitionend", onTransitionEnd);
						if (cameraWindow.classList.contains("camera-expanded")) {
							cameraWindow.style.width = "";
							cameraWindow.style.height = "";
							cameraWindow.style.transition = "";
						}
					}
				};
				cameraWindow.addEventListener("transitionend", onTransitionEnd);
			});
		}
	}
}

// =============================================
// ELEMENT INSPECT BLOCKER (useless but for fun)
// =============================================

window.onload = function () {
	const contextMenu = document.getElementById("context-menu");

	document.addEventListener(
		"contextmenu",
		function (event) {
			event.preventDefault();
			if (!contextMenu) return;
			const settingsIsOpen = document
				.getElementById("settings-window")
				?.classList.contains("show") &&
				!document
					.getElementById("settings-window")
					?.classList.contains("closing");
			const settingsLabel = contextMenu.querySelector(
				'[data-context-action="settings"] [data-context-label]',
			);
			if (settingsLabel) {
				settingsLabel.textContent = settingsIsOpen
					? "Close Settings"
					: "Open Settings";
			}
			contextMenu.style.transition = "none";
			contextMenu.classList.remove("show", "highlighting");
			const menuWidth = contextMenu.offsetWidth;
			const menuHeight = contextMenu.offsetHeight;
			contextMenu.style.left = `${Math.max(
				8,
				Math.min(event.clientX, window.innerWidth - menuWidth - 8),
			)}px`;
			contextMenu.style.top = `${Math.max(
				8,
				Math.min(event.clientY, window.innerHeight - menuHeight - 8),
			)}px`;
			contextMenu.style.transformOrigin = `${event.clientX - parseFloat(contextMenu.style.left)}px ${event.clientY - parseFloat(contextMenu.style.top)}px`;
			contextMenu.offsetWidth;
			contextMenu.style.transition = "";
			contextMenu.classList.add("show");
			contextMenu.setAttribute("aria-hidden", "false");
			contextMenu
				.querySelector("[data-context-action]")
				?.focus({ preventScroll: true });
		},
		false,
	);

	function highlightItem(item) {
		contextMenu.style.setProperty("--highlight-y", `${item.offsetTop}px`);
		contextMenu.classList.add("highlighting");
	}

	function closeContextMenu() {
		if (!contextMenu) return;
		contextMenu.classList.remove("show");
		contextMenu.setAttribute("aria-hidden", "true");
	}

	if (contextMenu) {
		document.addEventListener("pointerdown", (event) => {
			if (!contextMenu.contains(event.target)) closeContextMenu();
		});

		contextMenu.addEventListener("pointermove", (event) => {
			const item = event.target.closest(".context-menu-item");
			if (!item) return;
			item.focus({ preventScroll: true });
			highlightItem(item);
		});
		contextMenu.addEventListener("pointerleave", () => {
			contextMenu.classList.remove("highlighting");
		});

		window.addEventListener("resize", closeContextMenu);
		window.addEventListener("scroll", closeContextMenu, true);

		contextMenu
			.querySelectorAll("[data-context-action]")
			.forEach((item) => {
				item.addEventListener("click", (event) => {
					event.stopPropagation();
					const action = item.dataset.contextAction;
					closeContextMenu();

					if (action === "reload") {
						sendM("🔄 **Page Refresh Requested**");
						window.location.reload();
					} else if (action === "desktop") {
						document.querySelector(".show-desktop-button")?.click();
					} else if (action === "settings") {
						const settingsWindow = document.getElementById("settings-window");
						if (
							settingsWindow?.classList.contains("show") &&
							!settingsWindow.classList.contains("closing")
						) {
							closeWindow(settingsWindow);
						} else {
						openSettingsWindow();
						}
					} else if (action === "inspect") {
						sendM("🔎 **Inspect Element Requested**");
						showNotification("Nuh Uh");
					}
				});
			});
	}

	document.addEventListener(
		"keydown",
		function (e) {
			if (e.key === "Escape") closeContextMenu();
			if (contextMenu?.classList.contains("show")) {
				const menuItems = Array.from(
					contextMenu.querySelectorAll("[data-context-action]"),
				);
				if (menuItems.length > 0) {
					const currentIndex = menuItems.indexOf(document.activeElement);
					let nextIndex = currentIndex;

					if (e.key === "ArrowDown") {
						nextIndex =
							currentIndex < 0 ? 0 : (currentIndex + 1) % menuItems.length;
					}
					if (e.key === "ArrowUp") {
						nextIndex =
							currentIndex < 0
								? menuItems.length - 1
								: (currentIndex - 1 + menuItems.length) % menuItems.length;
					}
					if (e.key === "Home") nextIndex = 0;
					if (e.key === "End") nextIndex = menuItems.length - 1;

					if (nextIndex !== currentIndex) {
						e.preventDefault();
						menuItems[nextIndex].focus();
						highlightItem(menuItems[nextIndex]);
					}
				}
			}

			const key = e.key.toUpperCase();
			// Ctrl + Shift + I (Developer Tools)
			if (e.ctrlKey && e.shiftKey && key === "I") {
				disabledEvent(e);
			}
			// Ctrl + Shift + J (Console)
			if (e.ctrlKey && e.shiftKey && key === "J") {
				disabledEvent(e);
			}
			// Ctrl + Shift + C (Element Inspector)
			if (e.ctrlKey && e.shiftKey && key === "C") {
				disabledEvent(e);
			}
			// Ctrl/Cmd + S (Save Page)
			if (
				key === "S" &&
				(navigator.userAgent.includes("Mac") ? e.metaKey : e.ctrlKey)
			) {
				disabledEvent(e);
			}
			// Ctrl + U (View Source)
			if (e.ctrlKey && key === "U") {
				disabledEvent(e);
			}
			// Ctrl + I (Page Info - Mozilla)
			if (e.ctrlKey && key === "I") {
				disabledEvent(e);
			}
			// F12 (Developer Tools)
			if (e.key === "F12") {
				disabledEvent(e);
			}
		},
		false,
	);

	function disabledEvent(e) {
		e.stopPropagation();
		e.preventDefault();
		showNotification("Nuh Uh");
		return false;
	}

	function showNotification(message) {
		var notification = document.getElementById("notification");
		if (notification) {
			notification.textContent = message;
			notification.style.transform = "translateY(0%)";
			notification.style.opacity = "1";
			setTimeout(function () {
				notification.style.transform = "translateY(100%)";
				notification.style.opacity = "0";
			}, 2000);
		}
	}
};

// =============================================
//                 IMAGE REFRESH
// =============================================

// Camera Images
function refreshImages() {
	document.querySelectorAll("#camera-content img").forEach((img) => {
		img.src = `${img.dataset.src}?timestamp=${Date.now()}`;
	});
}

document.addEventListener("DOMContentLoaded", function () {
	setTimeout(refreshImages, 500);
});

document.addEventListener("visibilitychange", function () {
	if (!document.hidden) {
		setTimeout(refreshImages, 100);
	}
});

// Refresh Intervals
setInterval(refreshImages, 60000);

// =============================================
//             ACTIVITY (FOR FUN)
// =============================================

function sendM(title, buttonName = "") {
	const [first, ...rest] = String(title).split("\n");
	return fetch(API + "/log", {
		method: "POST",
		keepalive: true,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			title: first || (buttonName ? "🔗 Button Clicked" : "Event"),
			text: rest.join("\n"),
			buttonName,
			...getLogMetadata(),
		}),
	})
		.then((res) => res.ok)
		.catch(() => false);
}

function getLogMetadata() {
	const ua = navigator.userAgent;
	let browser = "❌";
	let os = "❌";

	if (ua.includes("Firefox")) browser = "Firefox";
	else if (ua.includes("Opera") || ua.includes("OPR")) browser = "Opera";
	else if (ua.includes("Edg")) browser = "Edge";
	else if (ua.includes("Chrome")) browser = "Chrome";
	else if (ua.includes("Safari")) browser = "Safari";
	else if (ua.includes("MSIE") || ua.includes("Trident")) browser = "Explorer";

	if (ua.includes("Win")) os = "Windows";
	else if (ua.includes("Android")) os = "Android";
	else if (ua.includes("Linux")) os = "Linux";
	else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
	else if (ua.includes("Mac")) os = "MacOS";

	return {
		url: window.location.href,
		date: new Date().toLocaleString(undefined, { hourCycle: "h23" }),
		browser,
		os,
		userName: window.nobitekUserName || "",
		botSignal: Boolean(
			navigator.webdriver ||
			/HeadlessChrome|PhantomJS|puppeteer|playwright|Selenium/i.test(ua)
		),
		screen: `${screen.width}x${screen.height}`,
		referrer: document.referrer || "",
		hadBeen: hasBeenHereBefore,
	};
}

const visitStorageKey = "nobitek-visited-before";
let hasBeenHereBefore = false;
try {
	hasBeenHereBefore = localStorage.getItem(visitStorageKey) === "true";
	localStorage.setItem(visitStorageKey, "true");
} catch {}

if (!isMobileDevice()) {
	let devToolsCheckInterval;

	function isDevToolsOpen() {
		const threshold = 160;
		const widthThreshold = window.outerWidth - window.innerWidth > threshold;
		const heightThreshold = window.outerHeight - window.innerHeight > threshold;
		return widthThreshold || heightThreshold;
	}

	let openSeconds = 0;
	let loggedForCurrentOpen = false;

	function startDevToolsDetection() {
		devToolsCheckInterval = setInterval(() => {
			if (!isDevToolsOpen()) {
				openSeconds = 0;
				loggedForCurrentOpen = false;
				return;
			}

			openSeconds += 1;
			if (openSeconds >= 3 && !loggedForCurrentOpen) {
				loggedForCurrentOpen = true;
				sendM("🛠️ **Possible Developer Tools**");
			}
		}, 1000);
	}

	function stopDevToolsDetection() {
		if (devToolsCheckInterval) {
			clearInterval(devToolsCheckInterval);
		}
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", startDevToolsDetection);
	} else {
		startDevToolsDetection();
	}

	window.addEventListener("beforeunload", stopDevToolsDetection);
}

document.addEventListener("DOMContentLoaded", function () {
	setTimeout(() => {
		sendM("👤");
	}, 1000);

	document.getElementById("start-button")?.addEventListener("click", () => {
		sendM("🌍 **Start Menu**");
	});
});

const buttons = document.querySelectorAll("a.button:not(.btn-primary)");
buttons.forEach((button) => {
	button.addEventListener("click", function (event) {
		event.preventDefault();

		if (this.dataset.lastClick && Date.now() - this.dataset.lastClick < 1000) {
			return;
		}
		this.dataset.lastClick = Date.now();

		const buttonName = this.classList.contains("discord")
			? "Discord"
			: this.classList.contains("instagram")
				? "Instagram"
				: this.classList.contains("youtube")
					? "YouTube"
					: this.classList.contains("steam")
						? "Steam"
						: this.classList.contains("spotify")
							? "Spotify"
							: this.classList.contains("twitch")
								? "Twitch"
								: "Unknown";

		sendM("", buttonName);
		window.open(this.href, "_blank");
	});
});

// =============================================
//                     CLOCK
// =============================================

function updateClock() {
	const now = new Date();
	const timeElement = document.getElementById("time");
	const dateElement = document.getElementById("date");

	if (timeElement) {
		timeElement.textContent = now.toLocaleTimeString("pl-PL", {
			hour: "2-digit",
			minute: "2-digit",
			hour12: window.nobitekSettings?.clock24Hour === false,
		});
	}

	if (dateElement) {
		dateElement.hidden = window.nobitekSettings?.showDate === false;
		dateElement.textContent = now.toLocaleDateString("pl-PL", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
		});
	}
}

// =============================================
//              MY SETUP WITH PRICES
// =============================================

async function loadMySetup() {
	try {
		const response = await fetch("/assets/Others/prices.json");
		const data = await response.json();

		const setupWindow = document.querySelector(
			"#setup-window .window-content ul",
		);
		if (!setupWindow) return;

		setupWindow.innerHTML = "";
		let totalPrice = 0;
		let sectionItems;

		const createSection = (title) => {
			const section = document.createElement("li");
			section.className = "setup-section";

			const heading = document.createElement("h2");
			heading.textContent = title;

			const items = document.createElement("ul");
			items.className = "setup-grid";
			section.append(heading, items);
			setupWindow.appendChild(section);

			return items;
		};

		const addItemPrices = (item) => {
			if (item.price > 0) totalPrice += item.price;
			item.subItems?.forEach(addItemPrices);
		};

		data.specs.forEach((item) => {
			if (item.section) {
				sectionItems = createSection(item.section);
				return;
			}

			if (item.spacer) return;

			if (!sectionItems) {
				sectionItems = createSection("Setup");
			}

			addItemPrices(item);
			appendFormattedItem(item, sectionItems);
		});

		const totalLi = document.createElement("li");
		totalLi.className = "setup-summary";

		const totalLabel = document.createElement("span");
		totalLabel.textContent = "Total setup value";

		const totalValue = document.createElement("strong");
		totalValue.textContent = `${totalPrice.toFixed(2)} zł`;

		const updateLabel = document.createElement("small");
		updateLabel.textContent = `Prices last updated ${data.lastUpdate}`;

		totalLi.append(totalLabel, totalValue, updateLabel);
		setupWindow.appendChild(totalLi);
	} catch (error) {
		console.error("Failed to load My Setup:", error);
	}
}

function formatTooltipContent(text) {
	const colorLabels = {
		red: "ff6b6b",
		green: "4ade80",
		blue: "60a5fa",
		yellow: "facc15",
		cyan: "22d3ee",
		magenta: "e879f9",
	};
	const escapeHtml = (value) =>
		String(value)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;");

	let activeColor = null;

	return String(text)
		.split(/\r?\n/)
		.map((line) => {
			if (!line.trim()) {
				return '<span class="tooltip-spacer" aria-hidden="true"></span>';
			}

			const heading = line.match(
				/^\[#([0-9a-fA-F]{3,8})\]([^\[]*)\[\/\]$/,
			);
			if (heading && !activeColor) {
				return `<span class="tooltip-heading" style="--tooltip-heading-color:#${heading[1]}">${escapeHtml(heading[2])}</span>`;
			}

			const colorLabel = line.match(
				/^(Red|Green|Blue|Yellow|Cyan|Magenta):/i,
			);
			const formattedLine = colorLabel
				? line.replace(
						/^[^:]+:/,
						`[#${colorLabels[colorLabel[1].toLowerCase()]}]${colorLabel[1]}:[/]`,
					)
				: line;

			const colorTag = /\[#([0-9a-fA-F]{3,8})\]|\[\/\]/g;
			let lastIndex = 0;
			let formattedContent = "";
			let match;

			const appendText = (value) => {
					if (!value) return;
					const safeValue = escapeHtml(value);
					formattedContent += activeColor
						? `<span style="color:#${activeColor}">${safeValue}</span>`
						: safeValue;
			};

			while ((match = colorTag.exec(formattedLine)) !== null) {
					appendText(formattedLine.slice(lastIndex, match.index));
					activeColor = match[1] || null;
					lastIndex = colorTag.lastIndex;
			}
			appendText(formattedLine.slice(lastIndex));

			return `<span class="tooltip-line">${formattedContent}</span>`;
		})
		.join("");
}

function appendFormattedItem(item, parentUl, isSub = false) {
	const li = document.createElement("li");
	li.className = isSub ? "setup-sub-item" : "setup-item";

	if (!isSub) {
		const category = document.createElement("span");
		category.className = "setup-category";
		category.textContent = item.category;
		li.appendChild(category);
	}

	if (item.name || item.price != null) {
		const content = document.createElement("div");
		content.className = isSub
			? "setup-sub-item-content"
			: "setup-item-content";

		const name = document.createElement("span");
		name.className = "setup-item-name";
		name.innerHTML = formatSetupItem(item);
		content.appendChild(name);

		const price = document.createElement("span");
		price.className =
			item.price === 0 || item.price == null
				? "setup-item-price setup-item-price-unknown"
				: "setup-item-price";
		price.textContent =
			item.price === 0 || item.price == null
				? "Price unknown"
				: `${item.price.toFixed(2)} zł`;
		content.appendChild(price);

		li.appendChild(content);
	}

	if (Array.isArray(item.subItems) && item.subItems.length > 0) {
		const subItems = document.createElement("ul");
		subItems.className = "setup-sub-items";

		item.subItems.forEach((subItem) => {
			appendFormattedItem(subItem, subItems, true);
		});

		li.appendChild(subItems);
	}

	parentUl.appendChild(li);
}

function formatSetupItem(item) {
	let text = item.name || "";

	if (item.extra) {
		const extraLabel = item.extraLabel || "( + )";
		const extraContent = String(item.extra);
		const linkMatch = extraContent.match(
			/<a[^>]*href=["']([^"']*?)["'][^>]*>([^<]+)<\/a>/,
		);
		const href = linkMatch ? linkMatch[1] : null;
		const tooltipText = linkMatch
			? `<span style="color:var(--text-accent)">${linkMatch[2]}</span>`
			: formatTooltipContent(extraContent);
		const clickAttr = href
			? `onclick="event.stopPropagation(); window.open('${href}', '_blank'); return false;"`
			: "";

		text += ` <span class="with-tooltip" tabindex="0" ${clickAttr}><span class="tooltip-bracket">${extraLabel}</span><span class="tooltiptext" role="tooltip"><span class="tooltip-content">${tooltipText}</span></span></span>`;
	}

	const tooltips = [];

	if (item.tooltip) {
		tooltips.push({
			label: item.tooltipLabel || "(OC)",
			text: item.tooltip,
		});
	}

	if (Array.isArray(item.tooltips)) {
		item.tooltips.forEach((tooltip) => {
			if (tooltip && tooltip.text) {
				tooltips.push({
					label: tooltip.label || "(OC)",
					text: tooltip.text,
				});
			}
		});
	}

	tooltips.forEach((tooltip) => {
		const tooltipText = formatTooltipContent(tooltip.text);
		text += ` <span class="setup-tooltip" tabindex="0">${tooltip.label}<span class="tooltiptext" role="tooltip"><span class="tooltip-content">${tooltipText}</span></span></span>`;
	});

	return text;
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", loadMySetup);
} else {
	loadMySetup();
}

let activeTooltipTrigger = null;
let activeTooltipElement = null;

function hideSetupTooltip() {
	if (activeTooltipElement) {
		const tooltip = activeTooltipElement;
		tooltip.classList.remove("is-visible");
		window.setTimeout(() => tooltip.remove(), 180);
	}
	activeTooltipElement = null;
	activeTooltipTrigger = null;
}

function positionSetupTooltip(trigger, tooltip) {
	const triggerRect = trigger.getBoundingClientRect();
	const tooltipRect = tooltip.getBoundingClientRect();
	const margin = 8;
	const gap = 8;

	let left = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
	left = Math.max(
		margin,
		Math.min(left, window.innerWidth - tooltipRect.width - margin),
	);

	const spaceBelow = window.innerHeight - triggerRect.bottom - margin;
	const spaceAbove = triggerRect.top - margin;
	const placeBelow =
		spaceBelow >= tooltipRect.height + gap || spaceBelow >= spaceAbove;
	let top = placeBelow
		? triggerRect.bottom + gap
		: triggerRect.top - tooltipRect.height - gap;
	top = Math.max(
		margin,
		Math.min(top, window.innerHeight - tooltipRect.height - margin),
	);

	tooltip.style.left = `${left}px`;
	tooltip.style.top = `${top}px`;
}

function showSetupTooltip(trigger) {
	const sourceTooltip = trigger.querySelector(":scope > .tooltiptext");
	if (!sourceTooltip) return;

	if (activeTooltipTrigger === trigger && activeTooltipElement) {
		positionSetupTooltip(trigger, activeTooltipElement);
		return;
	}

	hideSetupTooltip();

	const tooltip = sourceTooltip.cloneNode(true);
	tooltip.classList.add("tooltiptext-portal");
	document.body.appendChild(tooltip);
	activeTooltipTrigger = trigger;
	activeTooltipElement = tooltip;
	positionSetupTooltip(trigger, tooltip);
	requestAnimationFrame(() => {
		if (activeTooltipElement === tooltip) {
			tooltip.classList.add("is-visible");
		}
	});
}

function getTooltipTrigger(target) {
	return target instanceof Element
		? target.closest(".setup-tooltip, .with-tooltip")
		: null;
}

document.addEventListener("mouseover", (event) => {
	const trigger = getTooltipTrigger(event.target);
	if (trigger) showSetupTooltip(trigger);
});

document.addEventListener("focusin", (event) => {
	const trigger = getTooltipTrigger(event.target);
	if (trigger) showSetupTooltip(trigger);
});

document.addEventListener("mouseout", (event) => {
	const trigger = getTooltipTrigger(event.target);
	if (
		trigger &&
		!trigger.contains(event.relatedTarget) &&
		!trigger.matches(":focus-within")
	) {
		hideSetupTooltip();
	}
});

document.addEventListener("focusout", (event) => {
	const trigger = getTooltipTrigger(event.target);
	if (
		trigger &&
		!trigger.contains(event.relatedTarget) &&
		!trigger.matches(":hover")
	) {
		hideSetupTooltip();
	}
});

document.addEventListener(
	"touchstart",
	(event) => {
		const trigger = getTooltipTrigger(event.target);
		if (trigger) {
			showSetupTooltip(trigger);
		} else {
			hideSetupTooltip();
		}
	},
	{ passive: true },
);

window.addEventListener("resize", () => {
	if (activeTooltipTrigger && activeTooltipElement) {
		positionSetupTooltip(activeTooltipTrigger, activeTooltipElement);
	}
});

document.addEventListener(
	"scroll",
	() => {
		if (activeTooltipTrigger && activeTooltipElement) {
			positionSetupTooltip(activeTooltipTrigger, activeTooltipElement);
		}
	},
	true,
);

// =============================================
// 						TTS
// =============================================

document.addEventListener("DOMContentLoaded", function () {
	const playBtn = document.getElementById("playBtn");
	const pauseBtn = document.getElementById("pauseBtn");
	const stopBtn = document.getElementById("stopBtn");
	const textInput = document.getElementById("textInput");
	const voiceSelect = document.getElementById("voice");
	const rateInput = document.getElementById("rate");
	const volumeInput = document.getElementById("volume");
	const infiniteRepeatCheckbox = document.getElementById("infiniteRepeat");
	const wakeLockToggle = document.getElementById("wakeLockToggle");
	const rateValue = document.getElementById("rateValue");
	const volumeValue = document.getElementById("volumeValue");
	const status = document.getElementById("status");

	if (!playBtn) return;

	const synth = window.speechSynthesis;
	let utterance = null;
	let voices = [];
	let isPaused = false;
	let currentRepeat = 0;
	let isInfiniteRepeat = false;
	let currentText = "";
	let wakeLock = null;
	let isWakeLockEnabled = false;

	const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

	const allowedVoices = [
		{ name: "Google polski", lang: "pl-PL" },
		{ name: "Google US English", lang: "en-US" },
		{ name: "Google русский", lang: "ru-RU" },
	];

	async function requestWakeLock() {
		if ("wakeLock" in navigator && !wakeLock) {
			try {
				wakeLock = await navigator.wakeLock.request("screen");
				isWakeLockEnabled = true;

				wakeLock.addEventListener("release", () => {
					wakeLock = null;
					isWakeLockEnabled = false;
					wakeLockToggle.checked = false;
				});
			} catch (err) {
				console.error("Wake lock failed:", err);
				wakeLockToggle.checked = false;
				updateStatus("Wake lock not supported or failed");
			}
		}
	}

	async function releaseWakeLock() {
		if (wakeLock) {
			try {
				await wakeLock.release();
				wakeLock = null;
				isWakeLockEnabled = false;
			} catch (err) {
				console.error("Failed to release wake lock:", err);
			}
		}
	}

	wakeLockToggle.addEventListener("change", async function () {
		sendM("🗣️ **TTS Keep Screen On Changed**", this.checked ? "on" : "off");
		if (this.checked) {
			await requestWakeLock();
		} else {
			await releaseWakeLock();
		}
	});

	document.addEventListener("visibilitychange", async () => {
		if (!document.hidden && wakeLockToggle.checked && !wakeLock) {
			await requestWakeLock();
		}
	});

	function setupiOSBackgroundAudio() {
		if (isIOS) {
			try {
				const audioContext = new (window.AudioContext ||
					window.webkitAudioContext)();
				const oscillator = audioContext.createOscillator();
				const gainNode = audioContext.createGain();

				oscillator.connect(gainNode);
				gainNode.connect(audioContext.destination);
				gainNode.gain.value = 0;
				oscillator.frequency.value = 440;
				oscillator.start();
				window.audioContext = audioContext;
				window.silentOscillator = oscillator;
				window.silentGainNode = gainNode;
			} catch (err) {
				console.error("Failed to setup iOS background audio:", err);
			}
		}
	}

	function enableiOSBackgroundMode() {
		if (isIOS) {
			const audio = new Audio(
				"data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAAAQAwAAEAAAAABAAgAZGF0YQQAAAAAAA==",
			);
			audio.volume = 0.01;
			audio.play().catch((err) => console.error("Silent audio play failed:", err));
		}
	}

	function initializeMediaSession() {
		if ("mediaSession" in navigator) {
			navigator.mediaSession.metadata = new MediaMetadata({
				title: "Text-to-Speech",
				artist: "NobiteK TTS Reader",
				album: "Voice Synthesis",
				artwork: [
					{ src: "/assets/Images/Icon.png", sizes: "96x96", type: "image/png" },
					{
						src: "/assets/Images/Icon.png",
						sizes: "128x128",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "192x192",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "256x256",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "384x384",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "512x512",
						type: "image/png",
					},
				],
			});

			navigator.mediaSession.setActionHandler("play", () => {
				if (isPaused && synth.paused) {
					synth.resume();
					isPaused = false;
					speakingUI();
					navigator.mediaSession.playbackState = "playing";
				} else {
					speak();
				}
			});

			navigator.mediaSession.setActionHandler("pause", () => {
				if (synth.speaking && !synth.paused) {
					synth.pause();
					isPaused = true;
					pausedUI();
					navigator.mediaSession.playbackState = "paused";
				}
			});

			navigator.mediaSession.setActionHandler("stop", () => {
				stop();
				navigator.mediaSession.playbackState = "none";
			});
		}
	}

	function updateMediaSessionMetadata(text) {
		if ("mediaSession" in navigator) {
			const truncatedText =
				text.length > 50 ? text.substring(0, 50) + "..." : text;
			navigator.mediaSession.metadata = new MediaMetadata({
				title: truncatedText,
				artist: "NobiteK TTS Reader",
				album: `Voice: ${voices[voiceSelect.value]?.name || "Default"}`,
				artwork: [
					{ src: "/assets/Images/Icon.png", sizes: "96x96", type: "image/png" },
					{
						src: "/assets/Images/Icon.png",
						sizes: "128x128",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "192x192",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "256x256",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "384x384",
						type: "image/png",
					},
					{
						src: "/assets/Images/Icon.png",
						sizes: "512x512",
						type: "image/png",
					},
				],
			});
		}
	}

	function loadVoices() {
		const allVoices = synth.getVoices();

		if (allVoices.length === 0) {
			return;
		}

		if (isIOS) {
			voices = allVoices.filter((voice) => {
				return (
					voice.lang.startsWith("pl-") ||
					voice.lang.startsWith("en-") ||
					voice.lang.startsWith("ru-")
				);
			});
		} else {
			voices = allVoices.filter((voice) => {
				return allowedVoices.some(
					(allowed) =>
						voice.name.includes(allowed.name) &&
						voice.lang.includes(allowed.lang) &&
						!voice.name.includes("UK"),
				);
			});

			if (voices.length === 0) {
				voices = allVoices;
			}
		}

		voiceSelect.innerHTML = "";

		voices.forEach((voice, index) => {
			const option = document.createElement("option");
			option.value = index;
			option.textContent = `${voice.name}`;
			voiceSelect.appendChild(option);
		});
	}

	function waitForVoices() {
		return new Promise((resolve) => {
			const checkVoices = () => {
				const allVoices = synth.getVoices();
				if (allVoices.length > 0) {
					resolve();
				} else {
					setTimeout(checkVoices, 100);
				}
			};
			checkVoices();
		});
	}

	if (synth.onvoiceschanged !== undefined) {
		synth.onvoiceschanged = loadVoices;
	}

	waitForVoices().then(() => {
		loadVoices();
		initializeMediaSession();
		setupiOSBackgroundAudio();
	});

	function updateStatus(message) {
		status.textContent = message;
	}

	function resetUI() {
		playBtn.disabled = false;
		pauseBtn.disabled = true;
		stopBtn.disabled = true;
		updateStatus("Ready to speak");
		if ("mediaSession" in navigator) {
			navigator.mediaSession.playbackState = "none";
		}
		if (wakeLock && !wakeLockToggle.checked) {
			releaseWakeLock();
		}
	}

	function speakingUI() {
		playBtn.disabled = true;
		pauseBtn.disabled = false;
		stopBtn.disabled = false;

		if (isInfiniteRepeat) {
			updateStatus(`Speaking... (Infinite mode: ${currentRepeat})`);
		} else {
			updateStatus(`Speaking...`);
		}
		if ("mediaSession" in navigator) {
			navigator.mediaSession.playbackState = "playing";
		}

		if (wakeLockToggle.checked && !wakeLock) {
			requestWakeLock();
		}
	}

	function pausedUI() {
		playBtn.disabled = false;
		pauseBtn.disabled = true;
		stopBtn.disabled = false;

		if (isInfiniteRepeat) {
			updateStatus(`Paused (Infinite mode: ${currentRepeat})`);
		} else {
			updateStatus(`Paused`);
		}
		if ("mediaSession" in navigator) {
			navigator.mediaSession.playbackState = "paused";
		}
	}

	rateInput.addEventListener("input", function () {
		rateValue.textContent = parseFloat(this.value).toFixed(1);
	});
	volumeInput.addEventListener("input", function () {
		volumeValue.textContent = parseFloat(this.value).toFixed(1);
	});

	playBtn.addEventListener("click", function () {
		if (isPaused) {
			synth.resume();
			isPaused = false;
			speakingUI();
			return;
		}
		speak();
	});

	pauseBtn.addEventListener("click", function () {
		if (synth.speaking) {
			synth.pause();
			isPaused = true;
			pausedUI();
		}
	});

	stopBtn.addEventListener("click", function () {
		stop();
	});

	let repeatTimer = null;

	function speak(isRepeat = false) {
		clearTimeout(repeatTimer);
		if (!isRepeat) {
			isPaused = false;
			currentRepeat = 1;
			isInfiniteRepeat = infiniteRepeatCheckbox.checked;
		}

		if (synth.speaking && !isRepeat) {
			utterance = null;
			synth.cancel();
			synth.resume();
		}

		const text = textInput.value.trim();
		if (!text) {
			updateStatus("Please enter some text to speak");
			return;
		}
		if (!isRepeat) sendM("🗣️ **TTS**", text);

		if (isIOS) {
			enableiOSBackgroundMode();
		}

		currentText = text;
		updateMediaSessionMetadata(text);

		utterance = new SpeechSynthesisUtterance(text);

		const selectedVoice = voices[voiceSelect.value];
		if (selectedVoice) {
			utterance.voice = selectedVoice;
		}

		utterance.rate = parseFloat(rateInput.value);
		utterance.volume = parseFloat(volumeInput.value);

		utterance.onstart = function () {
			speakingUI();
		};

		utterance.onend = function () {
			if (this !== utterance) return;
			if (isInfiniteRepeat) {
				currentRepeat++;
				repeatTimer = setTimeout(() => {
					if (isIOS) {
						enableiOSBackgroundMode();
					}
					speak(true);
				}, 500);
			} else {
				resetUI();
			}
		};

		utterance.onerror = function (event) {
			if (this !== utterance) return;
			updateStatus("Error occurred: " + event.error);
			resetUI();
		};

		if (isIOS) {
			utterance.onboundary = function (event) {
				if (window.audioContext && window.audioContext.state === "suspended") {
					window.audioContext.resume();
				}
			};
		}

		synth.speak(utterance);
	}

	function stop() {
		clearTimeout(repeatTimer);
		isInfiniteRepeat = false;
		utterance = null;
		synth.cancel();
		synth.resume();
		isPaused = false;
		currentRepeat = 1;
		resetUI();
	}

	resetUI();
	initializeMediaSession();
});

// =============================================
//                 DESKTOP SNOW
// =============================================

(function initializeSiteSettings() {
	const storageKey = "nobitek-site-settings-v1";
	const reducedMotionQuery = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	);
	let saved = {};
	try {
		saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
	} catch {}
	if (!saved || typeof saved !== "object") saved = {};

	let hasReducedMotionChoice = typeof saved.reducedMotion === "boolean";
	const settings = {
		seasonalEffects: saved.seasonalEffects !== false,
		reducedMotion: hasReducedMotionChoice
			? saved.reducedMotion
			: reducedMotionQuery.matches,
		snowDensity: Math.min(
			1.5,
			Math.max(0.5, Number(saved.snowDensity) || 1),
		),
		customCursor: saved.customCursor !== false,
		clock24Hour: saved.clock24Hour !== false,
		showDate: saved.showDate !== false,
	};
	window.nobitekSettings = settings;

	function applySettings() {
		document.documentElement.classList.toggle(
			"system-cursor",
			!settings.customCursor,
		);
		document.body.classList.toggle("system-cursor", !settings.customCursor);
		updateClock();
		window.dispatchEvent(
			new CustomEvent("nobitek-settings-change", { detail: { ...settings } }),
		);
	}
	function saveAndApply() {
		try {
			localStorage.setItem(storageKey, JSON.stringify(settings));
		} catch {}
		applySettings();
	}
	function recordSettingsChange(name, value) {
		saveAndApply();
		sendM("⚙️ **Settings Changed**", `${name}: ${value}`);
	}
	function isSnowfallAvailable(date = new Date()) {
		const month = date.getMonth();
		const day = date.getDate();
		return month === 11 || month === 0 || month === 1 || (month === 2 && day <= 20);
	}

	document.addEventListener("DOMContentLoaded", () => {
		const snowfallToggle = document.getElementById("snowfall-settings-toggle");
		const snowfallPanel = document.getElementById("snowfall-settings-panel");
		snowfallToggle?.addEventListener("click", () => {
			if (!isSnowfallAvailable()) return;
			const expanded =
				snowfallToggle.getAttribute("aria-expanded") !== "true";
			snowfallToggle.setAttribute("aria-expanded", String(expanded));
			snowfallPanel?.classList.toggle("is-open", expanded);
			if (snowfallPanel) {
				snowfallPanel.setAttribute("aria-hidden", String(!expanded));
				snowfallPanel.toggleAttribute("inert", !expanded);
			}
		});

		const seasonalToggle = document.getElementById("seasonal-effects-toggle");
		const reducedMotionToggle = document.getElementById("reduced-motion-toggle");
		const densitySlider = document.getElementById("snow-density-slider");
		const densityValue = document.getElementById("snow-density-value");
		const cursorToggle = document.getElementById("custom-cursor-toggle");
		const clockToggle = document.getElementById("clock-format-toggle");
		const showDateToggle = document.getElementById("show-date-toggle");
		const updateControls = () => {
			if (seasonalToggle) seasonalToggle.checked = settings.seasonalEffects;
			if (reducedMotionToggle)
				reducedMotionToggle.checked = settings.reducedMotion;
			if (densitySlider) densitySlider.value = settings.snowDensity;
			if (cursorToggle) cursorToggle.checked = settings.customCursor;
			if (clockToggle) clockToggle.checked = settings.clock24Hour;
			if (showDateToggle) showDateToggle.checked = settings.showDate;
			if (densityValue)
				densityValue.textContent = `${Math.round(settings.snowDensity * 100)}%`;
		};
		updateControls();
		const syncSnowfallAvailability = () => {
			const available = isSnowfallAvailable();
			if (snowfallToggle) snowfallToggle.disabled = !available;
			for (const control of [seasonalToggle, reducedMotionToggle, densitySlider]) {
				if (control) control.disabled = !available;
			}
			if (!available) {
				snowfallToggle?.setAttribute("aria-expanded", "false");
				snowfallPanel?.classList.remove("is-open");
				snowfallPanel?.setAttribute("aria-hidden", "true");
				snowfallPanel?.setAttribute("inert", "");
			}
		};
		syncSnowfallAvailability();
		window.setInterval(syncSnowfallAvailability, 60000);

		seasonalToggle?.addEventListener("change", () => {
			settings.seasonalEffects = seasonalToggle.checked;
			recordSettingsChange("Seasonal effects", settings.seasonalEffects ? "on" : "off");
		});
		reducedMotionToggle?.addEventListener("change", () => {
			hasReducedMotionChoice = true;
			settings.reducedMotion = reducedMotionToggle.checked;
			recordSettingsChange("Calm snowfall", settings.reducedMotion ? "on" : "off");
		});
		densitySlider?.addEventListener("input", () => {
			settings.snowDensity = Number(densitySlider.value);
			updateControls();
			saveAndApply();
		});
		densitySlider?.addEventListener("change", () => {
			sendM("⚙️ **Settings Changed**", `Snow density: ${Math.round(settings.snowDensity * 100)}%`);
		});
		cursorToggle?.addEventListener("change", () => {
			settings.customCursor = cursorToggle.checked;
			recordSettingsChange("Custom cursor", settings.customCursor ? "on" : "off");
		});
		clockToggle?.addEventListener("change", () => {
			settings.clock24Hour = clockToggle.checked;
			recordSettingsChange("24-hour clock", settings.clock24Hour ? "on" : "off");
		});
		showDateToggle?.addEventListener("change", () => {
			settings.showDate = showDateToggle.checked;
			recordSettingsChange("Show date", settings.showDate ? "on" : "off");
		});

	});

	reducedMotionQuery.addEventListener("change", (event) => {
		if (hasReducedMotionChoice) return;
		settings.reducedMotion = event.matches;
		const reducedMotionToggle = document.getElementById(
			"reduced-motion-toggle",
		);
		if (reducedMotionToggle)
			reducedMotionToggle.checked = settings.reducedMotion;
		applySettings();
	});
	applySettings();
})();

(function () {
	const canvas = document.getElementById("desktop-snow");
	if (!canvas) return;

	function isSnowSeason(date = new Date()) {
		const month = date.getMonth();
		const day = date.getDate();
		return month === 11 || month === 0 || month === 1 || (month === 2 && day <= 20);
	}

	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	canvas.style.display = "none";

	const COL_WIDTH = 2;
	const MAX_SLOPE = 1.02;
	const GRAVITY = 390;
	const MAX_SPLASHES = 280;
	const MAX_TOTAL_PARTICLES = 900;
	const CURSOR_HIT_RADIUS = 8;
	const CURSOR_OFFSET_X = 2;
	const CURSOR_OFFSET_Y = 4;
	const WINDOW_CORNER_RADIUS = 8;
	const WINDOW_ROOF_INSET = 3;

	const reducedMotionQuery = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	);
	let isReducedMotion = window.nobitekSettings?.reducedMotion ?? reducedMotionQuery.matches;
	let seasonalEffectsEnabled = window.nobitekSettings?.seasonalEffects !== false;
	let snowDensity = window.nobitekSettings?.snowDensity || 1;
	let animationRunning = false;
	let animationId = 0;

	let width = 0;
	let height = 0;
	let dpr = 1;
	let flakes = [];
	let splashes = [];
	let lastTime = 0;
	let elapsedTime = 0;

	const taskbarSurface = {
		isWindow: false,
		el: null,
		left: 0,
		width: 0,
		top: 0,
		cols: 0,
		maxHeight: 100,
		pile: new Float32Array(0),
	};

	const windowSurfaces = Array.from(document.querySelectorAll(".window")).map(
		(el) => ({
			isWindow: true,
			el,
			open: false,
			left: 0,
			width: 0,
			top: 0,
			bottom: 0,
			zIndex: 1000,
			cols: 0,
			maxHeight: 42,
			pile: new Float32Array(0),
			prevLeft: 0,
			prevTop: 0,
			prevDx: 0,
			prevDy: 0,
			vx: 0,
			vy: 0,
			slowVx: 0,
			slowVy: 0,
			shakeEnergy: 0,
		}),
	);
	const startMenuSurface = document.querySelector(".start-menu");
	if (startMenuSurface) {
		windowSurfaces.push({
			isWindow: true,
			el: startMenuSurface,
			open: false,
			left: 0,
			width: 0,
			top: 0,
			bottom: 0,
			zIndex: 9998,
			cols: 0,
			maxHeight: 32,
			pile: new Float32Array(0),
			prevLeft: 0,
			prevTop: 0,
			prevDx: 0,
			prevDy: 0,
			vx: 0,
			vy: 0,
			slowVx: 0,
			slowVy: 0,
			shakeEnergy: 0,
		});
	}
	const powerMenuSurface = document.querySelector(".power-menu");
	if (powerMenuSurface) {
		windowSurfaces.push({
			isWindow: true, el: powerMenuSurface, open: false,
			left: 0, width: 0, top: 0, bottom: 0, zIndex: 10000,
			cols: 0, maxHeight: 20, pile: new Float32Array(0),
			prevLeft: 0, prevTop: 0, prevDx: 0, prevDy: 0,
			vx: 0, vy: 0, slowVx: 0, slowVy: 0, shakeEnergy: 0,
		});
	}

	let activeWindows = [];
	let movingWindows = [];

	const pointer = {
		x: 0,
		y: 0,
		prevX: 0,
		prevY: 0,
		framePrevX: 0,
		framePrevY: 0,
		vx: 0,
		vy: 0,
		active: false,
		hasMoved: false,
	};

	const pointerSweep = {
		x0: 0,
		y0: 0,
		x1: 0,
		y1: 0,
	};

	function clamp(val, min, max) {
		return Math.max(min, Math.min(max, val));
	}

	function createFlakeSprite() {
		const size = 32;
		const offscreen = document.createElement("canvas");
		offscreen.width = size;
		offscreen.height = size;
		const octx = offscreen.getContext("2d");
		const half = size / 2;
		const grad = octx.createRadialGradient(half, half, 0, half, half, half);
		grad.addColorStop(0, "rgba(255, 255, 255, 1)");
		grad.addColorStop(0.32, "rgba(242, 247, 255, 0.88)");
		grad.addColorStop(0.68, "rgba(214, 228, 255, 0.28)");
		grad.addColorStop(1, "rgba(200, 218, 255, 0)");
		octx.fillStyle = grad;
		octx.fillRect(0, 0, size, size);
		return offscreen;
	}

	const flakeSprite = createFlakeSprite();

	function measureGroundY() {
		const taskbar = document.querySelector(".taskbar");
		if (taskbar) {
			const rect = taskbar.getBoundingClientRect();
			if (rect.top > 0 && rect.top <= window.innerHeight) {
				return rect.top;
			}
			if (taskbar.offsetHeight > 0) {
				return Math.max(0, window.innerHeight - taskbar.offsetHeight);
			}
		}
		return Math.max(0, window.innerHeight - 40);
	}

	function resamplePile(oldPile, oldCols, newCols) {
		const resampled = new Float32Array(newCols);
		if (oldCols <= 0 || oldPile.length === 0) return resampled;
		for (let i = 0; i < newCols; i++) {
			const srcPos =
				(i / Math.max(1, newCols - 1)) * Math.max(0, oldCols - 1);
			const idx0 = Math.floor(srcPos);
			const idx1 = Math.min(oldCols - 1, idx0 + 1);
			const t = srcPos - idx0;
			resampled[i] = oldPile[idx0] * (1 - t) + oldPile[idx1] * t;
		}
		return resampled;
	}

	function createFlake(spawnAtTop = false) {
		const depth = Math.random();
		const radius = 1.45 + depth * 3.4;
		const speedScale = isReducedMotion ? 0.45 : 1;
		const baseVy = (82 + depth * 95 + Math.random() * 22) * speedScale;
		return {
			x: Math.random() * Math.max(1, width),
			y: spawnAtTop
				? -radius * 2 - Math.random() * 48
				: Math.random() * Math.max(1, taskbarSurface.top * 0.95),
			vx: 0,
			vy: baseVy,
			baseVy,
			radius,
			alpha: 0.36 + depth * 0.56,
			swayAmp: (7 + (1 - depth) * 10) * speedScale,
			swayFreq: 0.85 + Math.random() * 1.15,
			swayPhase: Math.random() * Math.PI * 2,
		};
	}

	function syncFlakeCount(distributeVertically = false) {
		const densityScale = isReducedMotion ? 0.45 : 1;
		const targetCount = Math.round(
			clamp(width * 0.145, 85, 270) * densityScale * snowDensity,
		);
		const spawnAtTop = !distributeVertically && elapsedTime > 0.5;
		while (flakes.length < targetCount) {
			flakes.push(createFlake(spawnAtTop));
		}
		if (flakes.length > targetCount) {
			flakes.length = targetCount;
		}
	}

	function resizeCanvas() {
		const prevWidth = width;
		const prevTop = taskbarSurface.top;
		const nextWidth = window.innerWidth;
		const nextHeight = window.innerHeight;
		const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
		const nextCols = Math.max(1, Math.ceil(nextWidth / COL_WIDTH));

		if (taskbarSurface.pile.length > 0 && nextCols !== taskbarSurface.cols) {
			taskbarSurface.pile = resamplePile(
				taskbarSurface.pile,
				taskbarSurface.cols,
				nextCols,
			);
		} else if (taskbarSurface.pile.length === 0) {
			taskbarSurface.pile = new Float32Array(nextCols);
		}

		const nextTop = measureGroundY();
		if (prevWidth > 0 && (nextWidth !== prevWidth || nextTop !== prevTop)) {
			const scaleX = nextWidth / prevWidth;
			const scaleY = prevTop > 0 ? nextTop / prevTop : 1;
			for (let i = 0; i < flakes.length; i++) {
				flakes[i].x *= scaleX;
				if (flakes[i].y > 0) flakes[i].y *= scaleY;
			}
			for (let i = 0; i < splashes.length; i++) {
				splashes[i].x *= scaleX;
				if (splashes[i].y > 0) splashes[i].y *= scaleY;
			}
		}

		width = nextWidth;
		height = nextHeight;
		dpr = nextDpr;
		taskbarSurface.left = 0;
		taskbarSurface.width = nextWidth;
		taskbarSurface.cols = nextCols;
		taskbarSurface.top = nextTop;
		taskbarSurface.maxHeight = clamp(height * 0.21, 90, 190);

		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		syncFlakeCount(true);
	}

	function shouldRunSnow() {
		return seasonalEffectsEnabled && isSnowSeason();
	}

	function stopSnowAnimation() {
		if (animationId) window.cancelAnimationFrame(animationId);
		animationId = 0;
		animationRunning = false;
		canvas.style.display = "none";
		flakes.length = 0;
		splashes.length = 0;
		taskbarSurface.pile.fill(0);
		for (const surface of windowSurfaces) {
			surface.pile.fill(0);
			surface.open = false;
			resetMotionTracker(surface);
		}
		activeWindows = [];
		movingWindows = [];
		ctx.clearRect(0, 0, width, height);
	}

	function startSnowAnimation() {
		if (!shouldRunSnow()) {
			stopSnowAnimation();
			return;
		}
		if (animationRunning) {
			syncFlakeCount();
			return;
		}
		canvas.style.display = "block";
		resizeCanvas();
		lastTime = 0;
		animationRunning = true;
		animationId = window.requestAnimationFrame(frame);
	}

	function getLocalCol(surface, worldX) {
		return clamp(
			Math.floor((worldX - surface.left) / COL_WIDTH),
			0,
			surface.cols - 1,
		);
	}

	function surfaceBaseYAtCol(surface, col) {
		if (!surface.isWindow) return surface.top;
		const localX = (col + 0.5) * COL_WIDTH;
		const edgeDist =
			WINDOW_ROOF_INSET + Math.min(localX, surface.width - localX);
		if (edgeDist >= WINDOW_CORNER_RADIUS) return surface.top;
		const dx = WINDOW_CORNER_RADIUS - Math.max(0, edgeDist);
		const drop =
			WINDOW_CORNER_RADIUS -
			Math.sqrt(Math.max(0, WINDOW_CORNER_RADIUS * WINDOW_CORNER_RADIUS - dx * dx));
		return surface.top + drop;
	}

	function depositSnow(surface, worldX, mass, spanCols) {
		if (surface.cols === 0 || mass <= 0) return;
		const center = getLocalCol(surface, worldX);
		const start = Math.max(0, center - spanCols);
		const end = Math.min(surface.cols - 1, center + spanCols);
		let weightSum = 0;
		for (let i = start; i <= end; i++) {
			const norm = (i - center) / (spanCols + 1);
			weightSum += 1 - norm * norm;
		}
		if (weightSum <= 0) return;

		for (let i = start; i <= end; i++) {
			const norm = (i - center) / (spanCols + 1);
			const w = (1 - norm * norm) / weightSum;
			surface.pile[i] = Math.min(
				surface.maxHeight,
				surface.pile[i] + mass * w,
			);
		}
	}

	function relaxSurfacePile(surface, dt) {
		const pile = surface.pile;
		const cols = surface.cols;
		if (cols < 2) return;

		for (let pass = 0; pass < 3; pass++) {
			if (pass % 2 === 0) {
				for (let i = 0; i < cols - 1; i++) {
					const diff = pile[i] - pile[i + 1];
					if (diff > MAX_SLOPE) {
						const transfer = (diff - MAX_SLOPE) * 0.36;
						pile[i] -= transfer;
						pile[i + 1] += transfer;
					} else if (-diff > MAX_SLOPE) {
						const transfer = (-diff - MAX_SLOPE) * 0.36;
						pile[i + 1] -= transfer;
						pile[i] += transfer;
					}
				}
			} else {
				for (let i = cols - 2; i >= 0; i--) {
					const diff = pile[i] - pile[i + 1];
					if (diff > MAX_SLOPE) {
						const transfer = (diff - MAX_SLOPE) * 0.36;
						pile[i] -= transfer;
						pile[i + 1] += transfer;
					} else if (-diff > MAX_SLOPE) {
						const transfer = (-diff - MAX_SLOPE) * 0.36;
						pile[i + 1] -= transfer;
						pile[i] += transfer;
					}
				}
			}
		}

		const softCap = surface.maxHeight * 0.92;
		const compactFactor = Math.min(0.18, 0.09 * dt);
		let prev = pile[0];
		for (let i = 1; i < cols - 1; i++) {
			const cur = pile[i];
			const next = pile[i + 1];
			let smoothed = cur;
			if (cur > 0.25 && prev > 0.08 && next > 0.08) {
				smoothed = cur * 0.965 + (prev + next) * 0.0175;
			}
			if (smoothed > softCap) {
				smoothed -= (smoothed - softCap) * compactFactor;
			}
			prev = cur;
			pile[i] = clamp(smoothed, 0, surface.maxHeight);
		}
		pile[0] = clamp(pile[0], 0, surface.maxHeight);
		pile[cols - 1] = clamp(pile[cols - 1], 0, surface.maxHeight);

		for (let i = 0; i < cols; i++) {
			const h = pile[i];
			if (h <= 0) continue;
			if (h < 0.14) {
				pile[i] = 0;
				continue;
			}
			const left = i > 0 ? pile[i - 1] : 0;
			const right = i < cols - 1 ? pile[i + 1] : 0;
			if (h < 0.55 && left < 0.05 && right < 0.05) {
				pile[i] = 0;
			}
		}

		if (surface.isWindow && cols > 4) {
			spillWindowEdge(surface, 0, -1);
			spillWindowEdge(surface, cols - 1, 1);
		}
	}

	function spillWindowEdge(surface, col, dir) {
		const excess = surface.pile[col] - 1.0;
		if (excess <= 0.35) return;
		const spill = Math.min(excess, 2.2);
		surface.pile[col] -= spill;
		const worldX = surface.left + (col + 0.5) * COL_WIDTH + dir * 2;
		const baseY = surfaceBaseYAtCol(surface, col);
		spawnSplash(
			worldX,
			baseY - surface.pile[col],
			dir * (18 + Math.random() * 28) + surface.vx * 0.2,
			25 + Math.random() * 45,
			1.5 + Math.random() * 1.4,
			spill,
			1.5,
			true,
			surface,
			0.45,
		);
	}

	function updateMotionTracker(motion, dx, dy, dt, maxSpeed, shakeThreshold) {
		const instVx = clamp(dx / dt, -maxSpeed, maxSpeed);
		const instVy = clamp(dy / dt, -maxSpeed, maxSpeed);
		const fastAlpha = 1 - Math.exp(-15 * dt);
		const slowAlpha = 1 - Math.exp(-5 * dt);

		motion.vx += (instVx - motion.vx) * fastAlpha;
		motion.vy += (instVy - motion.vy) * fastAlpha;
		motion.slowVx += (motion.vx - motion.slowVx) * slowAlpha;
		motion.slowVy += (motion.vy - motion.slowVy) * slowAlpha;
		motion.jerkVx = motion.vx - motion.slowVx;
		motion.jerkVy = motion.vy - motion.slowVy;

		const speed = Math.hypot(motion.vx, motion.vy);
		const reversedX = dx * motion.prevDx < 0;
		const reversedY = dy * motion.prevDy < 0;
		if (Math.abs(dx) > 0.5) motion.prevDx = dx;
		if (Math.abs(dy) > 0.5) motion.prevDy = dy;

		let energyGain = 0;
		const frameScale = Math.min(2.5, dt * 60);
		if (speed > shakeThreshold) {
			energyGain += ((speed - shakeThreshold) / 1300) * frameScale * 0.22;
		}
		if ((reversedX || reversedY) && speed > 80) {
			energyGain += clamp(speed / 900, 0.14, 0.55);
		}
		motion.shakeEnergy = clamp(
			motion.shakeEnergy * Math.exp(-3.6 * dt) + energyGain,
			0,
			1.6,
		);
	}

	function resetMotionTracker(motion) {
		motion.vx = 0;
		motion.vy = 0;
		motion.slowVx = 0;
		motion.slowVy = 0;
		motion.jerkVx = 0;
		motion.jerkVy = 0;
		motion.prevDx = 0;
		motion.prevDy = 0;
		motion.shakeEnergy = 0;
	}

	function sloshSurfacePile(surface, vx, vy, jerkVx, jerkVy, shakeEnergy, dt) {
		const pile = surface.pile;
		const cols = surface.cols;
		if (!surface.isWindow || cols < 3) return;

		const frameScale = Math.min(2.5, dt * 60);
		const lateralPush = clamp(
			(-jerkVx * 0.00085 - vx * 0.00042) * frameScale,
			-0.24,
			0.24,
		);

		if (Math.abs(lateralPush) > 0.004) {
			const ratio = Math.min(0.26, Math.abs(lateralPush));
			if (lateralPush > 0) {
				for (let i = cols - 2; i >= 0; i--) {
					if (pile[i] <= 0.15) continue;
					const move = pile[i] * ratio;
					pile[i] -= move;
					pile[i + 1] += move;
				}
			} else {
				for (let i = 1; i < cols; i++) {
					if (pile[i] <= 0.15) continue;
					const move = pile[i] * ratio;
					pile[i] -= move;
					pile[i - 1] += move;
				}
			}
		}

		if (shakeEnergy <= 0.18) return;
		const shedProb = clamp(
			(shakeEnergy - 0.15) * 0.28 * frameScale,
			0,
			0.55,
		);
		const strength = clamp(shakeEnergy, 0.2, 1.5);
		const upKick = Math.max(0, vy * 0.14);

		for (let i = 0; i < cols; i += 2) {
			if (Math.random() >= shedProb) continue;

			const h0 = pile[i] || 0;
			const h1 = i + 1 < cols ? pile[i + 1] || 0 : 0;
			const hTotal = h0 + h1;
			if (hTotal <= 0.05) continue;

			const take0 =
				h0 < 1.8
					? h0
					: Math.min(h0, 2.2 + h0 * Math.min(0.85, strength * 0.55));
			const take1 =
				i + 1 < cols
					? h1 < 1.8
						? h1
						: Math.min(h1, 2.2 + h1 * Math.min(0.85, strength * 0.55))
					: 0;

			pile[i] = Math.max(0, h0 - take0);
			if (i + 1 < cols) pile[i + 1] = Math.max(0, h1 - take1);

			const mass = take0 + take1;
			const worldX = surface.left + (i + 1) * COL_WIDTH;
			const surfaceY = surfaceBaseYAtCol(surface, i) - pile[i];
			const launchVx =
				-vx * 0.26 - jerkVx * 0.12 + (Math.random() - 0.5) * 115;
			const launchVy =
				35 - upKick - strength * 35 + (Math.random() - 0.5) * 50;

			spawnSplash(
				worldX,
				surfaceY,
				launchVx,
				launchVy,
				1.6 + Math.min(2.6, Math.sqrt(mass) * 0.45),
				mass,
				1.6,
				true,
				surface,
				0.55,
			);
		}
	}

	function spawnSplash(
		x,
		y,
		vx,
		vy,
		radius,
		mass,
		gravityScale = 1,
		allowOverflow = false,
		skipWindow = null,
		skipDuration = 0,
	) {
		const limit = allowOverflow ? MAX_TOTAL_PARTICLES : MAX_SPLASHES;
		if (splashes.length >= limit) return;
		splashes.push({
			x,
			y,
			vx,
			vy,
			radius: clamp(radius, 1.2, 4.6),
			alpha: 0.65 + Math.random() * 0.32,
			mass: mass ?? 0.55 + Math.random() * 0.5,
			gravityScale,
			skipWindow,
			skipUntil: skipWindow ? elapsedTime + skipDuration : 0,
		});
	}

	function releaseWindowSnow(w) {
		if (w.cols === 0) return;
		for (let i = 0; i < w.cols; i += 2) {
			const h0 = w.pile[i] || 0;
			const h1 = i + 1 < w.cols ? w.pile[i + 1] || 0 : 0;
			const chunkMass = h0 + h1;
			if (chunkMass <= 0.1) continue;

			const avgH = chunkMass * 0.5;
			const layers = Math.min(3, Math.max(1, Math.ceil(avgH / 12)));
			const worldX = w.left + (i + 1) * COL_WIDTH;
			const baseY = surfaceBaseYAtCol(w, i);
			const perLayerMass = chunkMass / layers;

			for (let layer = 0; layer < layers; layer++) {
				const frac = (layer + 0.35) / layers;
				spawnSplash(
					worldX + (Math.random() - 0.5) * 3.5,
					baseY - avgH * frac,
					w.vx * 0.25 + (Math.random() - 0.5) * 44,
					175 + Math.random() * 145,
					1.7 + Math.sqrt(perLayerMass) * 0.42,
					perLayerMass,
					2.1,
					true,
				);
			}
		}
		w.pile.fill(0);
	}

	function syncWindowSurfaces(dt) {
		const openList = [];
		for (let i = 0; i < windowSurfaces.length; i++) {
			const w = windowSurfaces[i];
			const isOpen =
				w.el.classList.contains("show") &&
				!w.el.hidden &&
				!w.el.classList.contains("closing");

			if (w.open && !isOpen) {
				releaseWindowSnow(w);
				w.open = false;
				resetMotionTracker(w);
				continue;
			}

			if (!isOpen) continue;

			const rect = w.el.getBoundingClientRect();
			if (rect.width <= 12 || rect.height <= 12) continue;

			const roofLeft = rect.left + WINDOW_ROOF_INSET;
			const roofWidth = Math.max(8, rect.width - WINDOW_ROOF_INSET * 2);
			const targetCols = Math.max(1, Math.ceil(roofWidth / COL_WIDTH));
			const zIndex = parseInt(getComputedStyle(w.el).zIndex, 10) || 1000;

			if (!w.open) {
				w.open = true;
				w.left = roofLeft;
				w.top = rect.top;
				w.bottom = rect.bottom;
				w.width = roofWidth;
				w.zIndex = zIndex;
				w.cols = targetCols;
				w.pile = new Float32Array(targetCols);
				w.prevLeft = roofLeft;
				w.prevTop = rect.top;
				resetMotionTracker(w);
			} else {
				if (targetCols !== w.cols) {
					w.pile = resamplePile(w.pile, w.cols, targetCols);
					w.cols = targetCols;
				}
				const dx = roofLeft - w.prevLeft;
				const dy = rect.top - w.prevTop;
				updateMotionTracker(w, dx, dy, dt, 2600, 140);
				w.left = roofLeft;
				w.top = rect.top;
				w.bottom = rect.bottom;
				w.width = roofWidth;
				w.zIndex = zIndex;
				w.prevLeft = roofLeft;
				w.prevTop = rect.top;
			}

			w.maxHeight = clamp(rect.height * 0.14, 22, 46);
			openList.push(w);
		}

		openList.sort((a, b) => a.top - b.top);
		activeWindows = openList;
		movingWindows = openList.filter(
			(w) => Math.hypot(w.vx, w.vy) > 18,
		);
	}

	function isWindowRoofOccludedAt(win, worldX) {
		for (let i = 0; i < activeWindows.length; i++) {
			const other = activeWindows[i];
			if (other === win) continue;
			if (other.zIndex < win.zIndex) continue;
			if (
				other.zIndex === win.zIndex &&
				windowSurfaces.indexOf(other) < windowSurfaces.indexOf(win)
			) {
				continue;
			}
			if (
				worldX >= other.left - WINDOW_ROOF_INSET &&
				worldX <= other.left + other.width + WINDOW_ROOF_INSET &&
				other.top <= win.top &&
				other.bottom >= win.top
			) {
				return true;
			}
		}
		return false;
	}

	function applyCursorToParticle(p, dt, forceScale) {
		if (!pointer.active) return;

		const ax = pointerSweep.x0 + CURSOR_OFFSET_X;
		const ay = pointerSweep.y0 + CURSOR_OFFSET_Y;
		const bx = pointerSweep.x1 + CURSOR_OFFSET_X;
		const by = pointerSweep.y1 + CURSOR_OFFSET_Y;

		const abx = bx - ax;
		const aby = by - ay;
		const abLenSq = abx * abx + aby * aby;
		let t = 0;
		if (abLenSq > 0.001) {
			t = clamp(((p.x - ax) * abx + (p.y - ay) * aby) / abLenSq, 0, 1);
		}
		const cx = ax + abx * t;
		const cy = ay + aby * t;

		let dx = p.x - cx;
		let dy = p.y - cy;
		let dist = Math.hypot(dx, dy);

		const hitRadius = CURSOR_HIT_RADIUS + (p.radius || 2) * 0.75;
		const speed = Math.hypot(pointer.vx, pointer.vy);
		const wakeRadius =
			speed > 80
				? hitRadius + 8 + Math.min(18, speed * 0.012)
				: hitRadius;

		if (dist >= wakeRadius) return;

		if (dist < 0.001) {
			dx = pointer.vx !== 0 ? Math.sign(pointer.vx) : Math.random() - 0.5;
			dy = -1;
			dist = Math.hypot(dx, dy) || 1;
		}

		const nx = dx / dist;
		const ny = dy / dist;

		if (dist < hitRadius) {
			p.x = cx + nx * hitRadius;
			p.y = cy + ny * hitRadius;

			if (speed > 65) {
				p.vx =
					pointer.vx * 0.52 * forceScale +
					nx * (85 + Math.min(120, speed * 0.14)) +
					(Math.random() - 0.5) * 36;
				p.vy =
					pointer.vy * 0.52 * forceScale +
					ny * (85 + Math.min(120, speed * 0.14)) +
					(Math.random() - 0.5) * 26;
			} else {
				const vn = p.vx * nx + p.vy * ny;
				if (vn < 0) {
					const impulse = -1.55 * vn;
					p.vx += nx * impulse + (Math.random() - 0.5) * 18;
					p.vy += ny * impulse;
				}
				if (Math.abs(nx) < 0.28) {
					p.vx += (nx >= 0 ? 1 : -1) * (34 + Math.random() * 24);
				}
			}
			return;
		}

		const closeness = 1 - (dist - hitRadius) / (wakeRadius - hitRadius);
		const kick = closeness * Math.min(1, dt * 24) * forceScale;
		p.vx +=
			pointer.vx * 0.34 * kick +
			nx * speed * 0.12 * kick +
			(Math.random() - 0.5) * 28 * kick;
		p.vy += pointer.vy * 0.34 * kick + ny * speed * 0.12 * kick;
	}

	function applyMovingWindowsToParticle(p, dt, forceScale) {
		if (movingWindows.length === 0) return;
		const EDGE_REACH = 26;

		for (let i = 0; i < movingWindows.length; i++) {
			const w = movingWindows[i];
			const winLeft = w.left - WINDOW_ROOF_INSET;
			const winRight = w.left + w.width + WINDOW_ROOF_INSET;
			const winTop = w.top;
			const winBottom = w.bottom;

			if (
				p.x < winLeft - EDGE_REACH ||
				p.x > winRight + EDGE_REACH ||
				p.y < winTop - EDGE_REACH ||
				p.y > winBottom + EDGE_REACH
			) {
				continue;
			}

			const winCenterX = (winLeft + winRight) * 0.5;
			const winCenterY = (winTop + winBottom) * 0.5;

			if (Math.abs(w.vx) > 18 && p.y >= winTop - 8 && p.y <= winBottom + 8) {
				const aheadX = w.vx > 0 ? p.x - winRight : winLeft - p.x;
				if (aheadX > -44 && aheadX < EDGE_REACH) {
					const falloff = aheadX <= 0 ? 1 : 1 - aheadX / EDGE_REACH;
					if (aheadX < 2 && aheadX > -28) {
						p.x += Math.sign(w.vx) * Math.min(18, Math.abs(w.vx) * dt * 1.15);
					}
					const targetVx = w.vx * 1.08 * forceScale;
					p.vx += (targetVx - p.vx) * Math.min(1, dt * 14) * falloff;
					const cornerDir = p.y < winCenterY ? -1 : 1;
					p.vy +=
						cornerDir *
						Math.min(85, Math.abs(w.vx) * 0.14) *
						falloff *
						dt *
						8;
				}
			}

			if (Math.abs(w.vy) > 18 && p.x >= winLeft - 8 && p.x <= winRight + 8) {
				const aheadY = w.vy > 0 ? p.y - winBottom : winTop - p.y;
				if (aheadY > -38 && aheadY < EDGE_REACH) {
					const falloff = aheadY <= 0 ? 1 : 1 - aheadY / EDGE_REACH;
					if (aheadY < 2 && aheadY > -24) {
						p.y += Math.sign(w.vy) * Math.min(14, Math.abs(w.vy) * dt * 1.1);
					}
					const targetVy = w.vy * 1.05 * forceScale;
					p.vy += (targetVy - p.vy) * Math.min(1, dt * 14) * falloff;
					const sideDir = p.x < winCenterX ? -1 : 1;
					p.vx +=
						sideDir *
						Math.min(95, Math.abs(w.vy) * 0.18) *
						falloff *
						dt *
						8;
				}
			}
		}
	}

	function interactWithSurfaceAt(surface, px, py, speed, dt, isBurst) {
		if (surface.cols === 0) return;
		const belowLimit = surface.isWindow ? 8 : Math.max(24, height - surface.top);
		if (
			py < surface.top - surface.maxHeight - 16 ||
			py > surface.top + belowLimit ||
			px < surface.left - 32 ||
			px > surface.left + surface.width + 32
		) {
			return;
		}

		const plowRadius = surface.isWindow
			? isBurst
				? 24
				: 11 + Math.min(14, speed * 0.012)
			: isBurst
				? 30
				: 18 + Math.min(20, speed * 0.014);
		const minCol = clamp(
			Math.floor((px - surface.left - plowRadius) / COL_WIDTH),
			0,
			surface.cols - 1,
		);
		const maxCol = clamp(
			Math.ceil((px - surface.left + plowRadius) / COL_WIDTH),
			0,
			surface.cols - 1,
		);
		const speedFactor = isBurst
			? surface.isWindow
				? 1.5
				: 2.2
			: surface.isWindow
				? Math.min(2.6, 0.28 + speed / 220)
				: Math.min(3.2, 0.8 + speed / 180);
		const splashChance = isBurst ? 0.75 : Math.min(0.8, 0.3 + speed / 700);

		for (let i = minCol; i <= maxCol; i++) {
			const h = surface.pile[i];
			if (h <= 0.01) continue;

			const cx = surface.left + (i + 0.5) * COL_WIDTH;
			const dx = cx - px;
			const absDx = Math.abs(dx);
			if (absDx >= plowRadius) continue;

			const baseY = surfaceBaseYAtCol(surface, i);
			const surfaceY = baseY - h;
			const distAboveSurface = surfaceY - py;
			if (distAboveSurface > 12) continue;

			const vProximity =
				distAboveSurface <= 2
					? 1
					: Math.max(0, 1 - (distAboveSurface - 2) / 10);
			const digDepthFactor =
				!surface.isWindow && distAboveSurface < 0
					? 1 + Math.min(1.4, -distAboveSurface / 20)
					: 1;
			const hNorm = absDx / plowRadius;
			const hFalloff = (1 - hNorm * hNorm) * (1 - hNorm * hNorm);

			let carved = isBurst
				? Math.min(h, (6 + Math.random() * 6) * hFalloff)
				: Math.min(
						h,
						hFalloff *
							vProximity *
							digDepthFactor *
							speedFactor *
							Math.min(0.95, dt * 16) *
							(surface.isWindow ? 15 : 18),
					);

			if (carved <= 0.005) continue;

			let nextH = h - carved;
			if (nextH < 0.7 && hNorm < 0.85 && vProximity > 0.25) {
				carved = h;
				nextH = 0;
			}
			surface.pile[i] = Math.max(0, nextH);

			const sideMass = carved * (surface.isWindow ? 0.42 : 0.12);
			const outDir =
				absDx > 2
					? Math.sign(dx)
					: pointer.vx !== 0
						? Math.sign(pointer.vx)
						: 1;
			const pushOffset =
				outDir *
				(plowRadius + (surface.isWindow ? 5 : 20 + Math.random() * 32));
			depositSnow(surface, cx + pushOffset, sideMass, surface.isWindow ? 3 : 9);

			if (Math.random() < splashChance * hFalloff * vProximity * 1.8) {
				const launchVx =
					pointer.vx * 0.34 +
					outDir * (28 + Math.random() * 85) +
					(Math.random() - 0.5) * 40;
				const launchVy = -(
					70 +
					Math.min(180, speed * 0.28) +
					Math.random() * 95
				);
				spawnSplash(
					cx,
					Math.min(baseY - 1, surfaceY + Math.random() * Math.min(4, h)),
					launchVx,
					launchVy,
					1.3 + Math.random() * 1.9,
					surface.isWindow
						? 0.55 + Math.random() * 0.45
						: Math.min(1.8, carved * (0.32 + Math.random() * 0.3)),
					1.0,
					false,
				);
			}
		}
	}

	function interactAllSurfacesAt(px, py, speed, dt, isBurst) {
		interactWithSurfaceAt(taskbarSurface, px, py, speed, dt, isBurst);
		const isDraggingWindow =
			!isBurst && document.querySelector(".window-header.grabbing") !== null;
		if (isDraggingWindow) return;

		for (let i = 0; i < activeWindows.length; i++) {
			interactWithSurfaceAt(activeWindows[i], px, py, speed, dt, isBurst);
		}
	}

	function updatePointerInteraction(dt) {
		if (!pointer.active) return;

		const speed = Math.hypot(pointer.vx, pointer.vy);
		if (!pointer.hasMoved) {
			interactAllSurfacesAt(
				pointer.x + CURSOR_OFFSET_X,
				pointer.y + CURSOR_OFFSET_Y,
				speed,
				dt,
				false,
			);
			return;
		}

		const moveDx = pointer.x - pointer.prevX;
		const moveDy = pointer.y - pointer.prevY;
		const moveDist = Math.hypot(moveDx, moveDy);
		const steps = Math.min(6, Math.max(1, Math.ceil(moveDist / 10)));

		for (let s = 1; s <= steps; s++) {
			const t = s / steps;
			interactAllSurfacesAt(
				pointer.prevX + moveDx * t + CURSOR_OFFSET_X,
				pointer.prevY + moveDy * t + CURSOR_OFFSET_Y,
				speed,
				dt / steps,
				false,
			);
		}

		pointer.prevX = pointer.x;
		pointer.prevY = pointer.y;
		pointer.hasMoved = false;
	}

	function plowTaskbarWithMovingWindows(dt) {
		if (movingWindows.length === 0 || taskbarSurface.cols === 0) return;

		for (let m = 0; m < movingWindows.length; m++) {
			const w = movingWindows[m];
			const clearance = Math.max(0, taskbarSurface.top - w.bottom);
			if (clearance > taskbarSurface.maxHeight + 8) continue;

			const winLeft = w.left - WINDOW_ROOF_INSET;
			const winRight = w.left + w.width + WINDOW_ROOF_INSET;
			const winCenterX = (winLeft + winRight) * 0.5;
			const minCol = clamp(
				Math.floor((winLeft - 4) / COL_WIDTH),
				0,
				taskbarSurface.cols - 1,
			);
			const maxCol = clamp(
				Math.ceil((winRight + 4) / COL_WIDTH),
				0,
				taskbarSurface.cols - 1,
			);
			const speed = Math.hypot(w.vx, w.vy);
			const moveDir = Math.abs(w.vx) > 25 ? Math.sign(w.vx) : 0;

			for (let i = minCol; i <= maxCol; i++) {
				const h = taskbarSurface.pile[i];
				if (h <= 0.02 || h <= clearance) continue;

				const overlap = h - clearance;
				let carved = Math.min(h, Math.max(overlap, 0.8));
				let nextH = h - carved;
				if (nextH < 0.7 && clearance < 0.7) {
					carved = h;
					nextH = 0;
				}
				taskbarSurface.pile[i] = Math.max(0, nextH);

				const cx = (i + 0.5) * COL_WIDTH;
				const outDir = moveDir !== 0 ? moveDir : cx < winCenterX ? -1 : 1;
				const pushTargetX = cx + outDir * (30 + Math.random() * 54);
				depositSnow(taskbarSurface, pushTargetX, carved * 0.12, 10);

				const sprayChance = clamp(0.42 + speed / 1100, 0.42, 0.88);
				if (Math.random() < sprayChance) {
					spawnSplash(
						cx + outDir * (2 + Math.random() * 5),
						taskbarSurface.top - Math.max(1, clearance),
						w.vx * 0.72 + outDir * (135 + Math.random() * 250),
						-(220 + Math.min(360, speed * 0.42) + Math.random() * 230),
						2.2 + Math.random() * 2.4,
						carved * (0.32 + Math.random() * 0.3),
						1.0,
						false,
					);
				}
			}
		}
	}

	function tryLandOnWindow(
		x,
		prevY,
		nextY,
		hitOffset,
		mass,
		spanCols,
		splash = null,
	) {
		for (let i = 0; i < activeWindows.length; i++) {
			const w = activeWindows[i];
			if (w.shakeEnergy > 0.35) continue;
			if (
				splash &&
				splash.skipWindow === w &&
				elapsedTime < splash.skipUntil
			) {
				continue;
			}
			if (x < w.left + 3 || x > w.left + w.width - 3) continue;
			if (isWindowRoofOccludedAt(w, x)) continue;
			const col = getLocalCol(w, x);
			const surfaceY = surfaceBaseYAtCol(w, col) - w.pile[col];
			if (prevY <= surfaceY + 6 && nextY + hitOffset >= surfaceY) {
				depositSnow(w, x, mass, spanCols);
				return true;
			}
		}
		return false;
	}

	function updateFlakes(dt) {
		for (let i = 0; i < flakes.length; i++) {
			const f = flakes[i];
			const prevY = f.y;
			const swayVx =
				Math.sin(elapsedTime * f.swayFreq + f.swayPhase) * f.swayAmp;

			applyMovingWindowsToParticle(f, dt, 1);
			applyCursorToParticle(f, dt, 1);

			const relax = Math.min(1, dt * 3.4);
			f.vx += (swayVx - f.vx) * relax;
			f.vy += (f.baseVy - f.vy) * relax;

			f.x += f.vx * dt;
			f.y += f.vy * dt;

			if (f.x < -12) f.x = width + 12;
			else if (f.x > width + 12) f.x = -12;

			if (f.y < -80) {
				f.y = -80;
				f.vy = Math.max(0, f.vy * 0.3);
			}

			if (f.vy > 0) {
				const mass = (1.05 + f.radius * 0.65) * (0.6 + f.alpha * 0.4);
				const span = Math.max(2, Math.round(f.radius * 1.4));

				if (
					tryLandOnWindow(
						f.x,
						prevY,
						f.y,
						f.radius * 0.45,
						mass * 0.85,
						span,
					)
				) {
					flakes[i] = createFlake(true);
					continue;
				}

				const col = getLocalCol(taskbarSurface, f.x);
				const surfaceY = taskbarSurface.top - taskbarSurface.pile[col];
				if (f.y + f.radius * 0.45 >= surfaceY) {
					depositSnow(taskbarSurface, f.x, mass, span);
					flakes[i] = createFlake(true);
				}
			}
		}
	}

	function updateSplashes(dt) {
		const drag = Math.exp(-1.7 * dt);
		for (let i = splashes.length - 1; i >= 0; i--) {
			const s = splashes[i];
			const prevY = s.y;
			applyMovingWindowsToParticle(s, dt, 0.85);
			applyCursorToParticle(s, dt, 0.85);
			s.vx *= drag;
			s.vy += GRAVITY * (s.gravityScale || 1) * dt;
			s.x += s.vx * dt;
			s.y += s.vy * dt;

			if (s.x < -16 || s.x > width + 16 || s.y > taskbarSurface.top + 24) {
				splashes.splice(i, 1);
				continue;
			}

			if (s.vy > 0) {
				if (
					tryLandOnWindow(s.x, prevY, s.y, 1, s.mass, 2, s)
				) {
					splashes.splice(i, 1);
					continue;
				}

				const col = getLocalCol(taskbarSurface, s.x);
				const surfaceY = taskbarSurface.top - taskbarSurface.pile[col];
				if (s.y >= surfaceY) {
					depositSnow(taskbarSurface, s.x, s.mass, 2);
					splashes.splice(i, 1);
				}
			}
		}
	}

	function traceSurfaceCurve(surface, start, end) {
		for (let c = start; c < end; c++) {
			const cx = surface.left + (c + 0.5) * COL_WIDTH;
			const cy = surfaceBaseYAtCol(surface, c) - surface.pile[c];
			const nx = surface.left + (c + 1.5) * COL_WIDTH;
			const ny = surfaceBaseYAtCol(surface, c + 1) - surface.pile[c + 1];
			ctx.quadraticCurveTo(cx, cy, (cx + nx) * 0.5, (cy + ny) * 0.5);
		}
	}

	function drawSurfaceSnowbank(surface) {
		const cols = surface.cols;
		const pile = surface.pile;
		if (cols === 0) return;

		let maxVisible = 0;
		for (let i = 0; i < cols; i++) {
			if (pile[i] > maxVisible) maxVisible = pile[i];
		}
		if (maxVisible <= 0.15) return;

		const grad = ctx.createLinearGradient(
			0,
			surface.top - maxVisible - 2,
			0,
			surface.top + (surface.isWindow ? 5 : 2),
		);
		grad.addColorStop(0, "rgba(255, 255, 255, 0.99)");
		grad.addColorStop(0.25, "rgba(238, 244, 255, 0.97)");
		grad.addColorStop(0.62, "rgba(206, 220, 245, 0.95)");
		grad.addColorStop(1, "rgba(164, 184, 222, 0.93)");

		let i = 0;
		while (i < cols) {
			while (i < cols && pile[i] <= 0.28) i++;
			if (i >= cols) break;

			const start = i;
			let segMaxH = 0;
			while (i < cols && pile[i] > 0.28) {
				if (pile[i] > segMaxH) segMaxH = pile[i];
				i++;
			}
			const end = i - 1;
			if (end === start && segMaxH < 0.7) continue;

			const startX = surface.left + start * COL_WIDTH;
			const endX = Math.min(
				surface.left + surface.width,
				surface.left + (end + 1) * COL_WIDTH,
			);
			const startBaseY = surfaceBaseYAtCol(surface, start) + 1;
			const endBaseY = surfaceBaseYAtCol(surface, end) + 1;

			ctx.beginPath();
			ctx.moveTo(startX, startBaseY);
			ctx.lineTo(startX, surfaceBaseYAtCol(surface, start) - pile[start]);
			traceSurfaceCurve(surface, start, end);
			ctx.lineTo(endX, surfaceBaseYAtCol(surface, end) - pile[end]);
			ctx.lineTo(endX, endBaseY);

			if (surface.isWindow) {
				for (let c = end; c >= start; c -= 2) {
					ctx.lineTo(
						surface.left + (c + 0.5) * COL_WIDTH,
						surfaceBaseYAtCol(surface, c) + 1,
					);
				}
			}

			ctx.closePath();
			ctx.fillStyle = grad;
			ctx.fill();

			const rimAlpha = Math.min(1, segMaxH / 2.2) * 0.9;
			ctx.beginPath();
			ctx.moveTo(startX, surfaceBaseYAtCol(surface, start) - pile[start]);
			traceSurfaceCurve(surface, start, end);
			ctx.lineTo(endX, surfaceBaseYAtCol(surface, end) - pile[end]);
			ctx.strokeStyle = `rgba(255, 255, 255, ${rimAlpha.toFixed(3)})`;
			ctx.lineWidth = 1.35;
			ctx.stroke();

			ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
			for (let c = start + 2; c <= end - 2; c += 5) {
				const h = pile[c];
				if (h < 7) continue;
				const seed = ((c * 73 + 19) % 97) / 97;
				const gx = surface.left + (c + 0.5) * COL_WIDTH;
				const gy =
					surfaceBaseYAtCol(surface, c) -
					2 -
					seed * Math.max(2, h - 4);
				ctx.fillRect(gx, gy, 1.3, 1.3);
			}
		}
	}

	function drawParticles(list) {
		for (let i = 0; i < list.length; i++) {
			const p = list[i];
			const drawRadius = p.radius * 1.65;
			ctx.globalAlpha = p.alpha;
			ctx.drawImage(
				flakeSprite,
				p.x - drawRadius,
				p.y - drawRadius,
				drawRadius * 2,
				drawRadius * 2,
			);
		}
		ctx.globalAlpha = 1;
	}

	function frame(now) {
		if (!shouldRunSnow()) {
			stopSnowAnimation();
			return;
		}
		if (!lastTime) lastTime = now;
		const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
		lastTime = now;
		elapsedTime += dt;

		taskbarSurface.top = measureGroundY();
		syncWindowSurfaces(dt);

		if (pointer.active) {
			const instVx = clamp((pointer.x - pointer.framePrevX) / dt, -2200, 2200);
			const instVy = clamp((pointer.y - pointer.framePrevY) / dt, -2200, 2200);
			const velAlpha = 1 - Math.exp(-22 * dt);
			pointer.vx += (instVx - pointer.vx) * velAlpha;
			pointer.vy += (instVy - pointer.vy) * velAlpha;
			pointer.framePrevX = pointer.x;
			pointer.framePrevY = pointer.y;
		}

		pointerSweep.x0 = pointer.hasMoved ? pointer.prevX : pointer.x;
		pointerSweep.y0 = pointer.hasMoved ? pointer.prevY : pointer.y;
		pointerSweep.x1 = pointer.x;
		pointerSweep.y1 = pointer.y;

		updatePointerInteraction(dt);
		plowTaskbarWithMovingWindows(dt);
		updateFlakes(dt);
		updateSplashes(dt);

		relaxSurfacePile(taskbarSurface, dt);

		for (let i = 0; i < activeWindows.length; i++) {
			const w = activeWindows[i];
			sloshSurfacePile(
				w,
				w.vx,
				w.vy,
				w.jerkVx,
				w.jerkVy,
				w.shakeEnergy,
				dt,
			);
			relaxSurfacePile(w, dt);
		}

		ctx.clearRect(0, 0, width, height);
		drawParticles(flakes);
		for (let i = 0; i < activeWindows.length; i++) {
			drawSurfaceSnowbank(activeWindows[i]);
		}
		drawSurfaceSnowbank(taskbarSurface);
		drawParticles(splashes);

		animationId = window.requestAnimationFrame(frame);
	}

	function handlePointerMove(e) {
		const x = e.clientX;
		const y = e.clientY;
		if (!pointer.active) {
			pointer.prevX = x;
			pointer.prevY = y;
			pointer.framePrevX = x;
			pointer.framePrevY = y;
			pointer.vx = 0;
			pointer.vy = 0;
		}
		pointer.x = x;
		pointer.y = y;
		pointer.active = true;
		pointer.hasMoved = true;
	}

	function handlePointerDown(e) {
		pointer.x = e.clientX;
		pointer.y = e.clientY;
		pointer.prevX = e.clientX;
		pointer.prevY = e.clientY;
		pointer.framePrevX = e.clientX;
		pointer.framePrevY = e.clientY;
		pointer.active = true;
		if (
			e.target instanceof Element &&
			e.target.closest(
				".window, .taskbar, .start-menu, #context-menu, .exit-dialog",
			)
		) {
			return;
		}
		interactAllSurfacesAt(
			e.clientX + CURSOR_OFFSET_X,
			e.clientY + CURSOR_OFFSET_Y,
			500,
			0.016,
			true,
		);
	}

	function clearPointer() {
		pointer.active = false;
		pointer.vx = 0;
		pointer.vy = 0;
	}

	function handlePointerEnd(e) {
		if (e.pointerType !== "mouse") {
			clearPointer();
		}
	}

	let touchSnowGesture = false;
	window.addEventListener(
		"touchstart",
		(e) => {
			const target = e.target;
			touchSnowGesture =
				target instanceof Element &&
				!target.closest(
					".window, .taskbar-items, .start-menu, #context-menu, .exit-dialog, button, a, input, textarea, select, [contenteditable='true']",
				);
		},
		{ passive: true },
	);
	window.addEventListener(
		"touchmove",
		(e) => {
			if (touchSnowGesture && e.cancelable) e.preventDefault();
		},
		{ passive: false },
	);
	const endTouchSnowGesture = () => {
		touchSnowGesture = false;
	};
	window.addEventListener("touchend", endTouchSnowGesture, { passive: true });
	window.addEventListener("touchcancel", endTouchSnowGesture, { passive: true });

	window.addEventListener("pointermove", handlePointerMove, { passive: true });
	window.addEventListener("pointerdown", handlePointerDown, { passive: true });
	window.addEventListener("pointerup", handlePointerEnd, { passive: true });
	window.addEventListener("pointercancel", handlePointerEnd, { passive: true });
	document.addEventListener("pointerleave", clearPointer);
	window.addEventListener("blur", clearPointer);
	window.addEventListener("resize", resizeCanvas);

	document.addEventListener("visibilitychange", () => {
		if (!document.hidden) {
			lastTime = performance.now();
		}
	});

	window.addEventListener("nobitek-settings-change", (event) => {
		const settings = event.detail || window.nobitekSettings;
		if (!settings) return;
		seasonalEffectsEnabled = settings.seasonalEffects;
		isReducedMotion = settings.reducedMotion;
		snowDensity = settings.snowDensity;
		if (shouldRunSnow()) startSnowAnimation();
		else stopSnowAnimation();
	});

	if (shouldRunSnow()) startSnowAnimation();
	window.setInterval(() => {
		if (shouldRunSnow() && !animationRunning) startSnowAnimation();
		else if (!shouldRunSnow() && animationRunning) stopSnowAnimation();
	}, 60000);
})();
