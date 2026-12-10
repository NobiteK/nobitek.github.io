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
	const PRELOADER_DURATION = 2600;

	function lockScroll() {
		document.body.style.overflow = "hidden";
		document.body.style.position = "fixed";
		document.body.style.top = "0";
		document.body.style.width = "100%";
	}

	function unlockScroll() {
		document.body.style.overflow = "";
		document.body.style.position = "";
		document.body.style.top = "";
		document.body.style.width = "";
	}

	lockScroll();

	setTimeout(function () {
		const preloader = document.getElementById("preloader");
		if (preloader) {
			preloader.style.transition = "opacity 0.6s ease";
			preloader.style.opacity = "0";
			setTimeout(() => (preloader.style.display = "none"), 600);
		}
	}, 2000);

	window.addEventListener("load", function () {
		setTimeout(unlockScroll, PRELOADER_DURATION);
	});
})();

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
			startMenu.classList.toggle("show");
		});

		document.addEventListener("click", (e) => {
			if (!startButton.contains(e.target) && !startMenu.contains(e.target)) {
				startMenu.classList.remove("show");
			}
		});

		const exitDialog = document.getElementById("exit-confirm-dialog");
		const exitButton = document.getElementById("start-menu-exit");
		const cancelExitButton = document.getElementById("exit-cancel");
		const confirmExitButton = document.getElementById("exit-confirm");
		const shutdownScreen = document.getElementById("shutdown-screen");

		exitButton?.addEventListener("click", () => {
			startMenu.classList.remove("show");
			exitDialog?.showModal();
		});

		cancelExitButton?.addEventListener("click", () => {
			exitDialog?.close();
		});

		confirmExitButton?.addEventListener("click", () => {
			exitDialog?.close();
			shutdownScreen?.classList.add("is-active");
			document.body.classList.add("shutting-down");
			setTimeout(() => window.location.assign("https://www.google.com"), 900);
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
		const maxX = Math.max(0, window.innerWidth - windowWidth - 24);
		const taskbarHeight = document.querySelector(".taskbar")?.offsetHeight ?? 40;
		const maxY = Math.max(
			0,
			window.innerHeight - taskbarHeight - windowHeight - 24,
		);
		const minX = Math.min(24, maxX);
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
			const minLeft = Math.min(24, maxLeft);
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
	win.style.height = "";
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
	const taskbarItem = document.querySelector(
		`[data-window="${windowElement.id}"]`,
	);
	if (taskbarItem) updateTaskbarItem(taskbarItem, windowElement);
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

		const maxLeft = Math.max(0, window.innerWidth - openWindow.offsetWidth - 24);
		const maxTop = Math.max(
			0,
			window.innerHeight - taskbarHeight - openWindow.offsetHeight - 24,
		);
		const minLeft = Math.min(24, maxLeft);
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
		const startHeight = cameraWindow?.offsetHeight ?? 0;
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
			cameraWindow.style.height = `${startHeight}px`;
			requestAnimationFrame(() => {
				const taskbarHeight =
					document.querySelector(".taskbar")?.offsetHeight ?? 40;
				const maxHeight = Math.max(
					startHeight,
					innerHeight - taskbarHeight - 48,
				);
				const targetHeight = Math.min(cameraWindow.scrollHeight, maxHeight);
				cameraWindow.style.height = `${targetHeight}px`;
				const maxTop = Math.max(
					24,
					innerHeight - taskbarHeight - targetHeight - 24,
				);
				cameraWindow.style.top = `${Math.min(
					Math.max(24, cameraWindow.offsetTop),
					maxTop,
				)}px`;

				cameraWindow.addEventListener(
					"transitionend",
					(event) => {
						if (
							event.target === cameraWindow &&
							event.propertyName === "height"
						) {
							cameraWindow.style.height = "";
						}
					},
				);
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

			const startMenuIsOpen = document
				.querySelector(".start-menu")
				?.classList.contains("show");
			const startMenuLabel = contextMenu.querySelector(
				'[data-context-action="start"] [data-context-label]',
			);
			if (startMenuLabel) {
				startMenuLabel.textContent = startMenuIsOpen
					? "Close Start menu"
					: "Open Start menu";
			}

			// reset, zeby animacja odpalila sie od nowa w nowym miejscu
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
			// menu rosnie od strony kursora
			contextMenu.style.transformOrigin = `${event.clientX - parseFloat(contextMenu.style.left)}px ${event.clientY - parseFloat(contextMenu.style.top)}px`;
			contextMenu.offsetWidth; // wymusza przeliczenie stylow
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
						window.location.reload();
					} else if (action === "start") {
						document.querySelector(".start-menu")?.classList.toggle("show");
					} else if (action === "desktop") {
						document.querySelector(".show-desktop-button")?.click();
					} else if (action === "inspect") {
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
		screen: `${screen.width}x${screen.height}`,
		referrer: document.referrer || "❌",
	};
}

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

	document.querySelectorAll(".taskbar-item").forEach((item) => {
		item.addEventListener("click", function () {
			const windowId = this.dataset.window;
			if (
				this.dataset.lastClick &&
				Date.now() - this.dataset.lastClick < 1000
			) {
				return;
			}
			this.dataset.lastClick = Date.now();

			if (windowId === "camera-window") {
				sendM("📷 **Camera Window**");
			} else if (windowId === "tts-window") {
				sendM("🗣️ **TTS Window**");
			} else if (windowId === "setup-window") {
				sendM("🖥️ **My Setup Window**");
			} else if (windowId === "socials-window") {
				sendM("🔗 **Socials Window**");
			} else if (windowId === "contact-window") {
				sendM("📨 **Contact Window**");
			} else if (this.id === "start-button") {
				sendM("🌍 **Start Menu**");
			}
		});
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
		});
	}

	if (dateElement) {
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
