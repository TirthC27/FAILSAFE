// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
		get: ((e) => i[e]).bind(null, d),
		enumerable: !(s = n(i, d)) || s.enumerable
	});
	return e;
}, c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), l = /* @__PURE__ */ o(((e) => {
	function t(e, t) {
		var n = e.length;
		e.push(t);
		a: for (; 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break a;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			a: for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break a;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = !1, _ = typeof setTimeout == "function" ? setTimeout : null, v = typeof clearTimeout == "function" ? clearTimeout : null, y = typeof setImmediate < "u" ? setImmediate : null;
	function b(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function x(e) {
		if (h = !1, b(e), !m) {
			if (n(c) !== null) m = !0, S || (S = !0, ne());
			else {
				var t = n(l);
				t !== null && ae(x, t.startTime - e);
			}
		}
	}
	var S = !1, C = -1, w = 5, ee = -1;
	function T() {
		return g ? !0 : !(e.unstable_now() - ee < w);
	}
	function te() {
		if (g = !1, S) {
			var t = e.unstable_now();
			ee = t;
			var i = !0;
			try {
				a: {
					m = !1, h && (h = !1, v(C), C = -1), p = !0;
					var a = f;
					try {
						b: {
							for (b(t), d = n(c); d !== null && !(d.expirationTime > t && T());) {
								var o = d.callback;
								if (typeof o == "function") {
									d.callback = null, f = d.priorityLevel;
									var s = o(d.expirationTime <= t);
									if (t = e.unstable_now(), typeof s == "function") {
										d.callback = s, b(t), i = !0;
										break b;
									}
									d === n(c) && r(c), b(t);
								} else r(c);
								d = n(c);
							}
							if (d !== null) i = !0;
							else {
								var u = n(l);
								u !== null && ae(x, u.startTime - t), i = !1;
							}
						}
						break a;
					} finally {
						d = null, f = a, p = !1;
					}
					i = void 0;
				}
			} finally {
				i ? ne() : S = !1;
			}
		}
	}
	var ne;
	if (typeof y == "function") ne = function() {
		y(te);
	};
	else if (typeof MessageChannel < "u") {
		var re = new MessageChannel(), ie = re.port2;
		re.port1.onmessage = te, ne = function() {
			ie.postMessage(null);
		};
	} else ne = function() {
		_(te, 0);
	};
	function ae(t, n) {
		C = _(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : w = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_requestPaint = function() {
		g = !0;
	}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 1073741823;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(C), C = -1) : h = !0, ae(x, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, S || (S = !0, ne()))), r;
	}, e.unstable_shouldYield = T, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), u = /* @__PURE__ */ o(((e, t) => {
	t.exports = l();
})), d = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.consumer"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.for("react.activity"), p = Symbol.iterator;
	function m(e) {
		return typeof e != "object" || !e ? null : (e = p && e[p] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var h = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, g = Object.assign, _ = {};
	function v(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	v.prototype.isReactComponent = {}, v.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, v.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	};
	function y() {}
	y.prototype = v.prototype;
	function b(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	var x = b.prototype = new y();
	x.constructor = b, g(x, v.prototype), x.isPureReactComponent = !0;
	var S = Array.isArray;
	function C() {}
	var w = {
		H: null,
		A: null,
		T: null,
		S: null
	}, ee = Object.prototype.hasOwnProperty;
	function T(e, n, r) {
		var i = r.ref;
		return {
			$$typeof: t,
			type: e,
			key: n,
			ref: i === void 0 ? null : i,
			props: r
		};
	}
	function te(e, t) {
		return T(e.type, t, e.props);
	}
	function ne(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	function re(e) {
		var t = {
			"=": "=0",
			":": "=2"
		};
		return "$" + e.replace(/[=:]/g, function(e) {
			return t[e];
		});
	}
	var ie = /\/+/g;
	function ae(e, t) {
		return typeof e == "object" && e && e.key != null ? re("" + e.key) : t.toString(36);
	}
	function oe(e) {
		switch (e.status) {
			case "fulfilled": return e.value;
			case "rejected": throw e.reason;
			default: switch (typeof e.status == "string" ? e.then(C, C) : (e.status = "pending", e.then(function(t) {
				e.status === "pending" && (e.status = "fulfilled", e.value = t);
			}, function(t) {
				e.status === "pending" && (e.status = "rejected", e.reason = t);
			})), e.status) {
				case "fulfilled": return e.value;
				case "rejected": throw e.reason;
			}
		}
		throw e;
	}
	function se(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "bigint":
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n:
					c = !0;
					break;
				case d: return c = e._init, se(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + ae(e, 0) : a, S(o) ? (i = "", c != null && (i = c.replace(ie, "$&/") + "/"), se(o, r, i, "", function(e) {
			return e;
		})) : o != null && (ne(o) && (o = te(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(ie, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (S(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + ae(a, u), c += se(a, r, i, s, o);
		else if (u = m(e), typeof u == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + ae(a, u++), c += se(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return se(oe(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function ce(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return se(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function E(e) {
		if (e._status === -1) {
			var t = e._result;
			t = t(), t.then(function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = t);
			}, function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = t);
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var D = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, O = {
		map: ce,
		forEach: function(e, t, n) {
			ce(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return ce(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return ce(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!ne(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = O, e.Component = v, e.Fragment = r, e.Profiler = a, e.PureComponent = b, e.StrictMode = i, e.Suspense = l, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = w, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return w.H.useMemoCache(e);
		}
	}, e.cache = function(e) {
		return function() {
			return e.apply(null, arguments);
		};
	}, e.cacheSignal = function() {
		return null;
	}, e.cloneElement = function(e, t, n) {
		if (e == null) throw Error("The argument must be a React element, but you passed " + e + ".");
		var r = g({}, e.props), i = e.key;
		if (t != null) for (a in t.key !== void 0 && (i = "" + t.key), t) !ee.call(t, a) || a === "key" || a === "__self" || a === "__source" || a === "ref" && t.ref === void 0 || (r[a] = t[a]);
		var a = arguments.length - 2;
		if (a === 1) r.children = n;
		else if (1 < a) {
			for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
			r.children = o;
		}
		return T(e.type, i, r);
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		}, e.Provider = e, e.Consumer = {
			$$typeof: o,
			_context: e
		}, e;
	}, e.createElement = function(e, t, n) {
		var r, i = {}, a = null;
		if (t != null) for (r in t.key !== void 0 && (a = "" + t.key), t) ee.call(t, r) && r !== "key" && r !== "__self" && r !== "__source" && (i[r] = t[r]);
		var o = arguments.length - 2;
		if (o === 1) i.children = n;
		else if (1 < o) {
			for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
			i.children = s;
		}
		if (e && e.defaultProps) for (r in o = e.defaultProps, o) i[r] === void 0 && (i[r] = o[r]);
		return T(e, a, i);
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = ne, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: E
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = function(e) {
		var t = w.T, n = {};
		w.T = n;
		try {
			var r = e(), i = w.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(C, D);
		} catch (e) {
			D(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), w.T = t;
		}
	}, e.unstable_useCacheRefresh = function() {
		return w.H.useCacheRefresh();
	}, e.use = function(e) {
		return w.H.use(e);
	}, e.useActionState = function(e, t, n) {
		return w.H.useActionState(e, t, n);
	}, e.useCallback = function(e, t) {
		return w.H.useCallback(e, t);
	}, e.useContext = function(e) {
		return w.H.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e, t) {
		return w.H.useDeferredValue(e, t);
	}, e.useEffect = function(e, t) {
		return w.H.useEffect(e, t);
	}, e.useEffectEvent = function(e) {
		return w.H.useEffectEvent(e);
	}, e.useId = function() {
		return w.H.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return w.H.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return w.H.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return w.H.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return w.H.useMemo(e, t);
	}, e.useOptimistic = function(e, t) {
		return w.H.useOptimistic(e, t);
	}, e.useReducer = function(e, t, n) {
		return w.H.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return w.H.useRef(e);
	}, e.useState = function(e) {
		return w.H.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return w.H.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return w.H.useTransition();
	}, e.version = "19.2.8";
})), f = /* @__PURE__ */ o(((e, t) => {
	t.exports = d();
})), p = /* @__PURE__ */ o(((e) => {
	var t = f();
	function n(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function r() {}
	var i = {
		d: {
			f: r,
			r: function() {
				throw Error(n(522));
			},
			D: r,
			C: r,
			L: r,
			m: r,
			X: r,
			S: r,
			M: r
		},
		p: 0,
		findDOMNode: null
	}, a = Symbol.for("react.portal");
	function o(e, t, n) {
		var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
		return {
			$$typeof: a,
			key: r == null ? null : "" + r,
			children: e,
			containerInfo: t,
			implementation: n
		};
	}
	var s = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function c(e, t) {
		if (e === "font") return "";
		if (typeof t == "string") return t === "use-credentials" ? t : "";
	}
	e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i, e.createPortal = function(e, t) {
		var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11) throw Error(n(299));
		return o(e, t, null, r);
	}, e.flushSync = function(e) {
		var t = s.T, n = i.p;
		try {
			if (s.T = null, i.p = 2, e) return e();
		} finally {
			s.T = t, i.p = n, i.d.f();
		}
	}, e.preconnect = function(e, t) {
		typeof e == "string" && (t ? (t = t.crossOrigin, t = typeof t == "string" ? t === "use-credentials" ? t : "" : void 0) : t = null, i.d.C(e, t));
	}, e.prefetchDNS = function(e) {
		typeof e == "string" && i.d.D(e);
	}, e.preinit = function(e, t) {
		if (typeof e == "string" && t && typeof t.as == "string") {
			var n = t.as, r = c(n, t.crossOrigin), a = typeof t.integrity == "string" ? t.integrity : void 0, o = typeof t.fetchPriority == "string" ? t.fetchPriority : void 0;
			n === "style" ? i.d.S(e, typeof t.precedence == "string" ? t.precedence : void 0, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o
			}) : n === "script" && i.d.X(e, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0
			});
		}
	}, e.preinitModule = function(e, t) {
		if (typeof e == "string") {
			if (typeof t == "object" && t) {
				if (t.as == null || t.as === "script") {
					var n = c(t.as, t.crossOrigin);
					i.d.M(e, {
						crossOrigin: n,
						integrity: typeof t.integrity == "string" ? t.integrity : void 0,
						nonce: typeof t.nonce == "string" ? t.nonce : void 0
					});
				}
			} else t ?? i.d.M(e);
		}
	}, e.preload = function(e, t) {
		if (typeof e == "string" && typeof t == "object" && t && typeof t.as == "string") {
			var n = t.as, r = c(n, t.crossOrigin);
			i.d.L(e, n, {
				crossOrigin: r,
				integrity: typeof t.integrity == "string" ? t.integrity : void 0,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0,
				type: typeof t.type == "string" ? t.type : void 0,
				fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0,
				referrerPolicy: typeof t.referrerPolicy == "string" ? t.referrerPolicy : void 0,
				imageSrcSet: typeof t.imageSrcSet == "string" ? t.imageSrcSet : void 0,
				imageSizes: typeof t.imageSizes == "string" ? t.imageSizes : void 0,
				media: typeof t.media == "string" ? t.media : void 0
			});
		}
	}, e.preloadModule = function(e, t) {
		if (typeof e == "string") {
			if (t) {
				var n = c(t.as, t.crossOrigin);
				i.d.m(e, {
					as: typeof t.as == "string" && t.as !== "script" ? t.as : void 0,
					crossOrigin: n,
					integrity: typeof t.integrity == "string" ? t.integrity : void 0
				});
			} else i.d.m(e);
		}
	}, e.requestFormReset = function(e) {
		i.d.r(e);
	}, e.unstable_batchedUpdates = function(e, t) {
		return e(t);
	}, e.useFormState = function(e, t, n) {
		return s.H.useFormState(e, t, n);
	}, e.useFormStatus = function() {
		return s.H.useHostTransitionStatus();
	}, e.version = "19.2.8";
})), m = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = p();
})), h = /* @__PURE__ */ o(((e) => {
	var t = u(), n = f(), r = m();
	function i(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function a(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
	}
	function o(e) {
		var t = e, n = e;
		if (e.alternate) for (; t.return;) t = t.return;
		else {
			e = t;
			do
				t = e, t.flags & 4098 && (n = t.return), e = t.return;
			while (e);
		}
		return t.tag === 3 ? n : null;
	}
	function s(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function c(e) {
		if (e.tag === 31) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function l(e) {
		if (o(e) !== e) throw Error(i(188));
	}
	function d(e) {
		var t = e.alternate;
		if (!t) {
			if (t = o(e), t === null) throw Error(i(188));
			return t === e ? e : null;
		}
		for (var n = e, r = t;;) {
			var a = n.return;
			if (a === null) break;
			var s = a.alternate;
			if (s === null) {
				if (r = a.return, r !== null) {
					n = r;
					continue;
				}
				break;
			}
			if (a.child === s.child) {
				for (s = a.child; s;) {
					if (s === n) return l(a), e;
					if (s === r) return l(a), t;
					s = s.sibling;
				}
				throw Error(i(188));
			}
			if (n.return !== r.return) n = a, r = s;
			else {
				for (var c = !1, u = a.child; u;) {
					if (u === n) {
						c = !0, n = a, r = s;
						break;
					}
					if (u === r) {
						c = !0, r = a, n = s;
						break;
					}
					u = u.sibling;
				}
				if (!c) {
					for (u = s.child; u;) {
						if (u === n) {
							c = !0, n = s, r = a;
							break;
						}
						if (u === r) {
							c = !0, r = s, n = a;
							break;
						}
						u = u.sibling;
					}
					if (!c) throw Error(i(189));
				}
			}
			if (n.alternate !== r) throw Error(i(190));
		}
		if (n.tag !== 3) throw Error(i(188));
		return n.stateNode.current === n ? e : t;
	}
	function p(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e;
		for (e = e.child; e !== null;) {
			if (t = p(e), t !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	var h = Object.assign, g = Symbol.for("react.element"), _ = Symbol.for("react.transitional.element"), v = Symbol.for("react.portal"), y = Symbol.for("react.fragment"), b = Symbol.for("react.strict_mode"), x = Symbol.for("react.profiler"), S = Symbol.for("react.consumer"), C = Symbol.for("react.context"), w = Symbol.for("react.forward_ref"), ee = Symbol.for("react.suspense"), T = Symbol.for("react.suspense_list"), te = Symbol.for("react.memo"), ne = Symbol.for("react.lazy"), re = Symbol.for("react.activity"), ie = Symbol.for("react.memo_cache_sentinel"), ae = Symbol.iterator;
	function oe(e) {
		return typeof e != "object" || !e ? null : (e = ae && e[ae] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var se = Symbol.for("react.client.reference");
	function ce(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === se ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case y: return "Fragment";
			case x: return "Profiler";
			case b: return "StrictMode";
			case ee: return "Suspense";
			case T: return "SuspenseList";
			case re: return "Activity";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case v: return "Portal";
			case C: return e.displayName || "Context";
			case S: return (e._context.displayName || "Context") + ".Consumer";
			case w:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case te: return t = e.displayName || null, t === null ? ce(e.type) || "Memo" : t;
			case ne:
				t = e._payload, e = e._init;
				try {
					return ce(e(t));
				} catch {}
		}
		return null;
	}
	var E = Array.isArray, D = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, O = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, le = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, ue = [], de = -1;
	function fe(e) {
		return { current: e };
	}
	function pe(e) {
		0 > de || (e.current = ue[de], ue[de] = null, de--);
	}
	function k(e, t) {
		de++, ue[de] = e.current, e.current = t;
	}
	var me = fe(null), he = fe(null), ge = fe(null), _e = fe(null);
	function ve(e, t) {
		switch (k(ge, t), k(he, e), k(me, null), t.nodeType) {
			case 9:
			case 11:
				e = (e = t.documentElement) && (e = e.namespaceURI) ? Gd(e) : 0;
				break;
			default: if (e = t.tagName, t = t.namespaceURI) t = Gd(t), e = Kd(t, e);
			else switch (e) {
				case "svg":
					e = 1;
					break;
				case "math":
					e = 2;
					break;
				default: e = 0;
			}
		}
		pe(me), k(me, e);
	}
	function ye() {
		pe(me), pe(he), pe(ge);
	}
	function be(e) {
		e.memoizedState !== null && k(_e, e);
		var t = me.current, n = Kd(t, e.type);
		t !== n && (k(he, e), k(me, n));
	}
	function xe(e) {
		he.current === e && (pe(me), pe(he)), _e.current === e && (pe(_e), $f._currentValue = le);
	}
	var Se, Ce;
	function we(e) {
		if (Se === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			Se = t && t[1] || "", Ce = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + Se + e + Ce;
	}
	var Te = !1;
	function Ee(e, t) {
		if (!e || Te) return "";
		Te = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var r = { DetermineComponentFrameRoot: function() {
				try {
					if (t) {
						var n = function() {
							throw Error();
						};
						if (Object.defineProperty(n.prototype, "props", { set: function() {
							throw Error();
						} }), typeof Reflect == "object" && Reflect.construct) {
							try {
								Reflect.construct(n, []);
							} catch (e) {
								var r = e;
							}
							Reflect.construct(e, [], n);
						} else {
							try {
								n.call();
							} catch (e) {
								r = e;
							}
							e.call(n.prototype);
						}
					} else {
						try {
							throw Error();
						} catch (e) {
							r = e;
						}
						(n = e()) && typeof n.catch == "function" && n.catch(function() {});
					}
				} catch (e) {
					if (e && r && typeof e.stack == "string") return [e.stack, r.stack];
				}
				return [null, null];
			} };
			r.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, "name");
			i && i.configurable && Object.defineProperty(r.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var a = r.DetermineComponentFrameRoot(), o = a[0], s = a[1];
			if (o && s) {
				var c = o.split("\n"), l = s.split("\n");
				for (i = r = 0; r < c.length && !c[r].includes("DetermineComponentFrameRoot");) r++;
				for (; i < l.length && !l[i].includes("DetermineComponentFrameRoot");) i++;
				if (r === c.length || i === l.length) for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i];) i--;
				for (; 1 <= r && 0 <= i; r--, i--) if (c[r] !== l[i]) {
					if (r !== 1 || i !== 1) do
						if (r--, i--, 0 > i || c[r] !== l[i]) {
							var u = "\n" + c[r].replace(" at new ", " at ");
							return e.displayName && u.includes("<anonymous>") && (u = u.replace("<anonymous>", e.displayName)), u;
						}
					while (1 <= r && 0 <= i);
					break;
				}
			}
		} finally {
			Te = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? we(n) : "";
	}
	function De(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return we(e.type);
			case 16: return we("Lazy");
			case 13: return e.child !== t && t !== null ? we("Suspense Fallback") : we("Suspense");
			case 19: return we("SuspenseList");
			case 0:
			case 15: return Ee(e.type, !1);
			case 11: return Ee(e.type.render, !1);
			case 1: return Ee(e.type, !0);
			case 31: return we("Activity");
			default: return "";
		}
	}
	function Oe(e) {
		try {
			var t = "", n = null;
			do
				t += De(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var ke = Object.prototype.hasOwnProperty, Ae = t.unstable_scheduleCallback, je = t.unstable_cancelCallback, Me = t.unstable_shouldYield, Ne = t.unstable_requestPaint, Pe = t.unstable_now, Fe = t.unstable_getCurrentPriorityLevel, Ie = t.unstable_ImmediatePriority, Le = t.unstable_UserBlockingPriority, Re = t.unstable_NormalPriority, ze = t.unstable_LowPriority, Be = t.unstable_IdlePriority, Ve = t.log, He = t.unstable_setDisableYieldValue, Ue = null, We = null;
	function Ge(e) {
		if (typeof Ve == "function" && He(e), We && typeof We.setStrictMode == "function") try {
			We.setStrictMode(Ue, e);
		} catch {}
	}
	var Ke = Math.clz32 ? Math.clz32 : Ye, qe = Math.log, Je = Math.LN2;
	function Ye(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - (qe(e) / Je | 0) | 0;
	}
	var Xe = 256, Ze = 262144, Qe = 4194304;
	function $e(e) {
		var t = e & 42;
		if (t !== 0) return t;
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return e & 261888;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return e & 62914560;
			case 67108864: return 67108864;
			case 134217728: return 134217728;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 1073741824: return 0;
			default: return e;
		}
	}
	function et(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 134217727;
		return s === 0 ? (s = r & ~a, s === 0 ? o === 0 ? n || (n = r & ~e, n !== 0 && (i = $e(n))) : i = $e(o) : i = $e(s)) : (r = s & ~a, r === 0 ? (o &= s, o === 0 ? n || (n = s & ~e, n !== 0 && (i = $e(n))) : i = $e(o)) : i = $e(r)), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function tt(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function nt(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return t + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 134217728:
			case 268435456:
			case 536870912:
			case 1073741824: return -1;
			default: return -1;
		}
	}
	function rt() {
		var e = Qe;
		return Qe <<= 1, !(Qe & 62914560) && (Qe = 4194304), e;
	}
	function it(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function at(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function ot(e, t, n, r, i, a) {
		var o = e.pendingLanes;
		e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
		var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
		for (n = o & ~n; 0 < n;) {
			var u = 31 - Ke(n), d = 1 << u;
			s[u] = 0, c[u] = -1;
			var f = l[u];
			if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
				var p = f[u];
				p !== null && (p.lane &= -536870913);
			}
			n &= ~d;
		}
		r !== 0 && st(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
	}
	function st(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - Ke(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 1073741824 | n & 261930;
	}
	function ct(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - Ke(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function lt(e, t) {
		var n = t & -t;
		return n = n & 42 ? 1 : ut(n), (n & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function ut(e) {
		switch (e) {
			case 2:
				e = 1;
				break;
			case 8:
				e = 4;
				break;
			case 32:
				e = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				e = 128;
				break;
			case 268435456:
				e = 134217728;
				break;
			default: e = 0;
		}
		return e;
	}
	function dt(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 134217727 ? 32 : 268435456 : 8 : 2;
	}
	function ft() {
		var e = O.p;
		return e === 0 ? (e = window.event, e === void 0 ? 32 : hp(e.type)) : e;
	}
	function pt(e, t) {
		var n = O.p;
		try {
			return O.p = e, t();
		} finally {
			O.p = n;
		}
	}
	var mt = Math.random().toString(36).slice(2), ht = "__reactFiber$" + mt, gt = "__reactProps$" + mt, _t = "__reactContainer$" + mt, vt = "__reactEvents$" + mt, yt = "__reactListeners$" + mt, bt = "__reactHandles$" + mt, xt = "__reactResources$" + mt, St = "__reactMarker$" + mt;
	function Ct(e) {
		delete e[ht], delete e[gt], delete e[vt], delete e[yt], delete e[bt];
	}
	function wt(e) {
		var t = e[ht];
		if (t) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[_t] || n[ht]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = hf(e); e !== null;) {
					if (n = e[ht]) return n;
					e = hf(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function Tt(e) {
		if (e = e[ht] || e[_t]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function Et(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(i(33));
	}
	function Dt(e) {
		var t = e[xt];
		return t ||= e[xt] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		}, t;
	}
	function Ot(e) {
		e[St] = !0;
	}
	var kt = /* @__PURE__ */ new Set(), At = {};
	function jt(e, t) {
		A(e, t), A(e + "Capture", t);
	}
	function A(e, t) {
		for (At[e] = t, e = 0; e < t.length; e++) kt.add(t[e]);
	}
	var Mt = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Nt = {}, Pt = {};
	function Ft(e) {
		return ke.call(Pt, e) ? !0 : ke.call(Nt, e) ? !1 : Mt.test(e) ? Pt[e] = !0 : (Nt[e] = !0, !1);
	}
	function It(e, t, n) {
		if (Ft(t)) {
			if (n === null) e.removeAttribute(t);
			else {
				switch (typeof n) {
					case "undefined":
					case "function":
					case "symbol":
						e.removeAttribute(t);
						return;
					case "boolean":
						var r = t.toLowerCase().slice(0, 5);
						if (r !== "data-" && r !== "aria-") {
							e.removeAttribute(t);
							return;
						}
				}
				e.setAttribute(t, "" + n);
			}
		}
	}
	function Lt(e, t, n) {
		if (n === null) e.removeAttribute(t);
		else {
			switch (typeof n) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(t);
					return;
			}
			e.setAttribute(t, "" + n);
		}
	}
	function Rt(e, t, n, r) {
		if (r === null) e.removeAttribute(n);
		else {
			switch (typeof r) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(n);
					return;
			}
			e.setAttributeNS(t, n, "" + r);
		}
	}
	function zt(e) {
		switch (typeof e) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return e;
			case "object": return e;
			default: return "";
		}
	}
	function Bt(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function Vt(e, t, n) {
		var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
		if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
			var i = r.get, a = r.set;
			return Object.defineProperty(e, t, {
				configurable: !0,
				get: function() {
					return i.call(this);
				},
				set: function(e) {
					n = "" + e, a.call(this, e);
				}
			}), Object.defineProperty(e, t, { enumerable: r.enumerable }), {
				getValue: function() {
					return n;
				},
				setValue: function(e) {
					n = "" + e;
				},
				stopTracking: function() {
					e._valueTracker = null, delete e[t];
				}
			};
		}
	}
	function Ht(e) {
		if (!e._valueTracker) {
			var t = Bt(e) ? "checked" : "value";
			e._valueTracker = Vt(e, t, "" + e[t]);
		}
	}
	function Ut(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = Bt(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	function Wt(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	var Gt = /[\n"\\]/g;
	function Kt(e) {
		return e.replace(Gt, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function qt(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + zt(t)) : e.value !== "" + zt(t) && (e.value = "" + zt(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : Yt(e, o, zt(n)) : Yt(e, o, zt(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + zt(s) : e.removeAttribute("name");
	}
	function Jt(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				Ht(e);
				return;
			}
			n = n == null ? "" : "" + zt(n), t = t == null ? n : "" + zt(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), Ht(e);
	}
	function Yt(e, t, n) {
		t === "number" && Wt(e.ownerDocument) === e || e.defaultValue === "" + n || (e.defaultValue = "" + n);
	}
	function Xt(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + zt(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function Zt(e, t, n) {
		t != null && (t = "" + zt(t), t !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + zt(n);
	}
	function Qt(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(i(92));
				if (E(r)) {
					if (1 < r.length) throw Error(i(93));
					r = r[0];
				}
				n = r;
			}
			n ??= "", t = n;
		}
		n = zt(t), e.defaultValue = n, r = e.textContent, r === n && r !== "" && r !== null && (e.value = r), Ht(e);
	}
	function $t(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var en = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function tn(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || en.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function j(e, t, n) {
		if (t != null && typeof t != "object") throw Error(i(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "");
			for (var a in t) r = t[a], t.hasOwnProperty(a) && n[a] !== r && tn(e, a, r);
		} else for (var o in t) t.hasOwnProperty(o) && tn(e, o, t[o]);
	}
	function nn(e) {
		if (e.indexOf("-") === -1) return !1;
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var rn = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), an = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function on(e) {
		return an.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function M() {}
	var sn = null;
	function cn(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var ln = null, un = null;
	function dn(e) {
		var t = Tt(e);
		if (t && (e = t.stateNode)) {
			var n = e[gt] || null;
			a: switch (e = t.stateNode, t.type) {
				case "input":
					if (qt(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + Kt("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var a = r[gt] || null;
								if (!a) throw Error(i(90));
								qt(r, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name);
							}
						}
						for (t = 0; t < n.length; t++) r = n[t], r.form === e.form && Ut(r);
					}
					break a;
				case "textarea":
					Zt(e, n.value, n.defaultValue);
					break a;
				case "select": t = n.value, t != null && Xt(e, !!n.multiple, t, !1);
			}
		}
	}
	var fn = !1;
	function pn(e, t, n) {
		if (fn) return e(t, n);
		fn = !0;
		try {
			return e(t);
		} finally {
			if (fn = !1, (ln !== null || un !== null) && (Tu(), ln && (t = ln, e = un, un = ln = null, dn(t), e))) for (t = 0; t < e.length; t++) dn(e[t]);
		}
	}
	function mn(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[gt] || null;
		if (r === null) return null;
		n = r[t];
		a: switch (t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(r = !r.disabled) || (e = e.type, r = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !r;
				break a;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(i(231, t, typeof n));
		return n;
	}
	var hn = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, gn = !1;
	if (hn) try {
		var _n = {};
		Object.defineProperty(_n, "passive", { get: function() {
			gn = !0;
		} }), window.addEventListener("test", _n, _n), window.removeEventListener("test", _n, _n);
	} catch {
		gn = !1;
	}
	var vn = null, yn = null, bn = null;
	function xn() {
		if (bn) return bn;
		var e, t = yn, n = t.length, r, i = "value" in vn ? vn.value : vn.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return bn = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function Sn(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function Cn() {
		return !0;
	}
	function wn() {
		return !1;
	}
	function Tn(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? Cn : wn, this.isPropagationStopped = wn, this;
		}
		return h(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Cn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Cn);
			},
			persist: function() {},
			isPersistent: Cn
		}), t;
	}
	var En = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, Dn = Tn(En), On = h({}, En, {
		view: 0,
		detail: 0
	}), N = Tn(On), kn, An, jn, Mn = h({}, On, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: Un,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== jn && (jn && e.type === "mousemove" ? (kn = e.screenX - jn.screenX, An = e.screenY - jn.screenY) : An = kn = 0, jn = e), kn);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : An;
		}
	}), Nn = Tn(Mn), Pn = Tn(h({}, Mn, { dataTransfer: 0 })), Fn = Tn(h({}, On, { relatedTarget: 0 })), In = Tn(h({}, En, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Ln = Tn(h({}, En, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), Rn = Tn(h({}, En, { data: 0 })), zn = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, Bn = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, Vn = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function Hn(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = Vn[e]) ? !!t[e] : !1;
	}
	function Un() {
		return Hn;
	}
	var Wn = Tn(h({}, On, {
		key: function(e) {
			if (e.key) {
				var t = zn[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = Sn(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Bn[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: Un,
		charCode: function(e) {
			return e.type === "keypress" ? Sn(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? Sn(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), Gn = Tn(h({}, Mn, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), Kn = Tn(h({}, On, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: Un
	})), qn = Tn(h({}, En, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Jn = Tn(h({}, Mn, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), P = Tn(h({}, En, {
		newState: 0,
		oldState: 0
	})), Yn = [
		9,
		13,
		27,
		32
	], Xn = hn && "CompositionEvent" in window, Zn = null;
	hn && "documentMode" in document && (Zn = document.documentMode);
	var Qn = hn && "TextEvent" in window && !Zn, $n = hn && (!Xn || Zn && 8 < Zn && 11 >= Zn), er = " ", tr = !1;
	function nr(e, t) {
		switch (e) {
			case "keyup": return Yn.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function rr(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var ir = !1;
	function ar(e, t) {
		switch (e) {
			case "compositionend": return rr(t);
			case "keypress": return t.which === 32 ? (tr = !0, er) : null;
			case "textInput": return e = t.data, e === er && tr ? null : e;
			default: return null;
		}
	}
	function or(e, t) {
		if (ir) return e === "compositionend" || !Xn && nr(e, t) ? (e = xn(), bn = yn = vn = null, ir = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return $n && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var sr = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function cr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!sr[e.type] : t === "textarea";
	}
	function lr(e, t, n, r) {
		ln ? un ? un.push(r) : un = [r] : ln = r, t = Ad(t, "onChange"), 0 < t.length && (n = new Dn("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var ur = null, dr = null;
	function fr(e) {
		Cd(e, 0);
	}
	function pr(e) {
		if (Ut(Et(e))) return e;
	}
	function mr(e, t) {
		if (e === "change") return t;
	}
	var hr = !1;
	if (hn) {
		var gr;
		if (hn) {
			var _r = "oninput" in document;
			if (!_r) {
				var vr = document.createElement("div");
				vr.setAttribute("oninput", "return;"), _r = typeof vr.oninput == "function";
			}
			gr = _r;
		} else gr = !1;
		hr = gr && (!document.documentMode || 9 < document.documentMode);
	}
	function yr() {
		ur && (ur.detachEvent("onpropertychange", br), dr = ur = null);
	}
	function br(e) {
		if (e.propertyName === "value" && pr(dr)) {
			var t = [];
			lr(t, dr, e, cn(e)), pn(fr, t);
		}
	}
	function xr(e, t, n) {
		e === "focusin" ? (yr(), ur = t, dr = n, ur.attachEvent("onpropertychange", br)) : e === "focusout" && yr();
	}
	function Sr(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return pr(dr);
	}
	function Cr(e, t) {
		if (e === "click") return pr(t);
	}
	function wr(e, t) {
		if (e === "input" || e === "change") return pr(t);
	}
	function Tr(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var Er = typeof Object.is == "function" ? Object.is : Tr;
	function Dr(e, t) {
		if (Er(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!ke.call(t, i) || !Er(e[i], t[i])) return !1;
		}
		return !0;
	}
	function Or(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function kr(e, t) {
		var n = Or(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			a: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break a;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = Or(n);
		}
	}
	function Ar(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Ar(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function jr(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = Wt(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = Wt(e.document);
		}
		return t;
	}
	function Mr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var Nr = hn && "documentMode" in document && 11 >= document.documentMode, Pr = null, Fr = null, Ir = null, Lr = !1;
	function Rr(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		Lr || Pr == null || Pr !== Wt(r) || (r = Pr, "selectionStart" in r && Mr(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Ir && Dr(Ir, r) || (Ir = r, r = Ad(Fr, "onSelect"), 0 < r.length && (t = new Dn("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Pr)));
	}
	function zr(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var Br = {
		animationend: zr("Animation", "AnimationEnd"),
		animationiteration: zr("Animation", "AnimationIteration"),
		animationstart: zr("Animation", "AnimationStart"),
		transitionrun: zr("Transition", "TransitionRun"),
		transitionstart: zr("Transition", "TransitionStart"),
		transitioncancel: zr("Transition", "TransitionCancel"),
		transitionend: zr("Transition", "TransitionEnd")
	}, Vr = {}, Hr = {};
	hn && (Hr = document.createElement("div").style, "AnimationEvent" in window || (delete Br.animationend.animation, delete Br.animationiteration.animation, delete Br.animationstart.animation), "TransitionEvent" in window || delete Br.transitionend.transition);
	function Ur(e) {
		if (Vr[e]) return Vr[e];
		if (!Br[e]) return e;
		var t = Br[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in Hr) return Vr[e] = t[n];
		return e;
	}
	var Wr = Ur("animationend"), Gr = Ur("animationiteration"), Kr = Ur("animationstart"), qr = Ur("transitionrun"), Jr = Ur("transitionstart"), Yr = Ur("transitioncancel"), Xr = Ur("transitionend"), Zr = /* @__PURE__ */ new Map(), Qr = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	Qr.push("scrollEnd");
	function $r(e, t) {
		Zr.set(e, t), jt(t, [e]);
	}
	var ei = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, ti = [], ni = 0, ri = 0;
	function ii() {
		for (var e = ni, t = ri = ni = 0; t < e;) {
			var n = ti[t];
			ti[t++] = null;
			var r = ti[t];
			ti[t++] = null;
			var i = ti[t];
			ti[t++] = null;
			var a = ti[t];
			if (ti[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && ci(n, i, a);
		}
	}
	function ai(e, t, n, r) {
		ti[ni++] = e, ti[ni++] = t, ti[ni++] = n, ti[ni++] = r, ri |= r, e.lanes |= r, e = e.alternate, e !== null && (e.lanes |= r);
	}
	function oi(e, t, n, r) {
		return ai(e, t, n, r), li(e);
	}
	function si(e, t) {
		return ai(e, null, null, t), li(e);
	}
	function ci(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, r = a.alternate, r !== null && (r.childLanes |= n), a.tag === 22 && (e = a.stateNode, e === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - Ke(n), e = a.hiddenUpdates, r = e[i], r === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function li(e) {
		if (50 < gu) throw gu = 0, _u = null, Error(i(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var ui = {};
	function di(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function fi(e, t, n, r) {
		return new di(e, t, n, r);
	}
	function pi(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function mi(e, t) {
		var n = e.alternate;
		return n === null ? (n = fi(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 65011712, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function hi(e, t) {
		e.flags &= 65011714;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function gi(e, t, n, r, a, o) {
		var s = 0;
		if (r = e, typeof e == "function") pi(e) && (s = 1);
		else if (typeof e == "string") s = Z(e, n, me.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else a: switch (e) {
			case re: return e = fi(31, n, t, a), e.elementType = re, e.lanes = o, e;
			case y: return _i(n.children, a, o, t);
			case b:
				s = 8, a |= 24;
				break;
			case x: return e = fi(12, n, t, a | 2), e.elementType = x, e.lanes = o, e;
			case ee: return e = fi(13, n, t, a), e.elementType = ee, e.lanes = o, e;
			case T: return e = fi(19, n, t, a), e.elementType = T, e.lanes = o, e;
			default:
				if (typeof e == "object" && e) switch (e.$$typeof) {
					case C:
						s = 10;
						break a;
					case S:
						s = 9;
						break a;
					case w:
						s = 11;
						break a;
					case te:
						s = 14;
						break a;
					case ne:
						s = 16, r = null;
						break a;
				}
				s = 29, n = Error(i(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = fi(s, n, t, a), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function _i(e, t, n, r) {
		return e = fi(7, e, r, t), e.lanes = n, e;
	}
	function vi(e, t, n) {
		return e = fi(6, e, null, t), e.lanes = n, e;
	}
	function yi(e) {
		var t = fi(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function bi(e, t, n) {
		return t = fi(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var xi = /* @__PURE__ */ new WeakMap();
	function Si(e, t) {
		if (typeof e == "object" && e) {
			var n = xi.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: Oe(t)
			}, xi.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: Oe(t)
		};
	}
	var Ci = [], wi = 0, Ti = null, Ei = 0, Di = [], Oi = 0, ki = null, Ai = 1, ji = "";
	function Mi(e, t) {
		Ci[wi++] = Ei, Ci[wi++] = Ti, Ti = e, Ei = t;
	}
	function Ni(e, t, n) {
		Di[Oi++] = Ai, Di[Oi++] = ji, Di[Oi++] = ki, ki = e;
		var r = Ai;
		e = ji;
		var i = 32 - Ke(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - Ke(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, Ai = 1 << 32 - Ke(t) + i | n << i | r, ji = a + e;
		} else Ai = 1 << a | n << i | r, ji = e;
	}
	function Pi(e) {
		e.return !== null && (Mi(e, 1), Ni(e, 1, 0));
	}
	function Fi(e) {
		for (; e === Ti;) Ti = Ci[--wi], Ci[wi] = null, Ei = Ci[--wi], Ci[wi] = null;
		for (; e === ki;) ki = Di[--Oi], Di[Oi] = null, ji = Di[--Oi], Di[Oi] = null, Ai = Di[--Oi], Di[Oi] = null;
	}
	function Ii(e, t) {
		Di[Oi++] = Ai, Di[Oi++] = ji, Di[Oi++] = ki, Ai = t.id, ji = t.overflow, ki = e;
	}
	var Li = null, F = null, I = !1, Ri = null, zi = !1, Bi = Error(i(519));
	function Vi(e) {
		throw qi(Si(Error(i(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), Bi;
	}
	function Hi(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[ht] = e, t[gt] = r, n) {
			case "dialog":
				J("cancel", t), J("close", t);
				break;
			case "iframe":
			case "object":
			case "embed":
				J("load", t);
				break;
			case "video":
			case "audio":
				for (n = 0; n < xd.length; n++) J(xd[n], t);
				break;
			case "source":
				J("error", t);
				break;
			case "img":
			case "image":
			case "link":
				J("error", t), J("load", t);
				break;
			case "details":
				J("toggle", t);
				break;
			case "input":
				J("invalid", t), Jt(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				J("invalid", t);
				break;
			case "textarea": J("invalid", t), Qt(t, r.value, r.defaultValue, r.children);
		}
		n = r.children, typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || Id(t.textContent, n) ? (r.popover != null && (J("beforetoggle", t), J("toggle", t)), r.onScroll != null && J("scroll", t), r.onScrollEnd != null && J("scrollend", t), r.onClick != null && (t.onclick = M), t = !0) : t = !1, t || Vi(e, !0);
	}
	function Ui(e) {
		for (Li = e.return; Li;) switch (Li.tag) {
			case 5:
			case 31:
			case 13:
				zi = !1;
				return;
			case 27:
			case 3:
				zi = !0;
				return;
			default: Li = Li.return;
		}
	}
	function Wi(e) {
		if (e !== Li) return !1;
		if (!I) return Ui(e), I = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || qd(e.type, e.memoizedProps)), n = !n), n && F && Vi(e), Ui(e), t === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			F = mf(e);
		} else if (t === 31) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			F = mf(e);
		} else t === 27 ? (t = F, tf(e.type) ? (e = pf, pf = null, F = e) : F = t) : F = Li ? ff(e.stateNode.nextSibling) : null;
		return !0;
	}
	function Gi() {
		F = Li = null, I = !1;
	}
	function Ki() {
		var e = Ri;
		return e !== null && (nu === null ? nu = e : nu.push.apply(nu, e), Ri = null), e;
	}
	function qi(e) {
		Ri === null ? Ri = [e] : Ri.push(e);
	}
	var Ji = fe(null), Yi = null, Xi = null;
	function Zi(e, t, n) {
		k(Ji, t._currentValue), t._currentValue = n;
	}
	function Qi(e) {
		e._currentValue = Ji.current, pe(Ji);
	}
	function $i(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function ea(e, t, n, r) {
		var a = e.child;
		for (a !== null && (a.return = e); a !== null;) {
			var o = a.dependencies;
			if (o !== null) {
				var s = a.child;
				o = o.firstContext;
				a: for (; o !== null;) {
					var c = o;
					o = a;
					for (var l = 0; l < t.length; l++) if (c.context === t[l]) {
						o.lanes |= n, c = o.alternate, c !== null && (c.lanes |= n), $i(o.return, n, e), r || (s = null);
						break a;
					}
					o = c.next;
				}
			} else if (a.tag === 18) {
				if (s = a.return, s === null) throw Error(i(341));
				s.lanes |= n, o = s.alternate, o !== null && (o.lanes |= n), $i(s, n, e), s = null;
			} else s = a.child;
			if (s !== null) s.return = a;
			else for (s = a; s !== null;) {
				if (s === e) {
					s = null;
					break;
				}
				if (a = s.sibling, a !== null) {
					a.return = s.return, s = a;
					break;
				}
				s = s.return;
			}
			a = s;
		}
	}
	function ta(e, t, n, r) {
		e = null;
		for (var a = t, o = !1; a !== null;) {
			if (!o) {
				if (a.flags & 524288) o = !0;
				else if (a.flags & 262144) break;
			}
			if (a.tag === 10) {
				var s = a.alternate;
				if (s === null) throw Error(i(387));
				if (s = s.memoizedProps, s !== null) {
					var c = a.type;
					Er(a.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (a === _e.current) {
				if (s = a.alternate, s === null) throw Error(i(387));
				s.memoizedState.memoizedState !== a.memoizedState.memoizedState && (e === null ? e = [$f] : e.push($f));
			}
			a = a.return;
		}
		e !== null && ea(t, e, n, r), t.flags |= 262144;
	}
	function na(e) {
		for (e = e.firstContext; e !== null;) {
			if (!Er(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function ra(e) {
		Yi = e, Xi = null, e = e.dependencies, e !== null && (e.firstContext = null);
	}
	function ia(e) {
		return oa(Yi, e);
	}
	function aa(e, t) {
		return Yi === null && ra(e), oa(e, t);
	}
	function oa(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, Xi === null) {
			if (e === null) throw Error(i(308));
			Xi = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else Xi = Xi.next = t;
		return n;
	}
	var sa = typeof AbortController < "u" ? AbortController : function() {
		var e = [], t = this.signal = {
			aborted: !1,
			addEventListener: function(t, n) {
				e.push(n);
			}
		};
		this.abort = function() {
			t.aborted = !0, e.forEach(function(e) {
				return e();
			});
		};
	}, ca = t.unstable_scheduleCallback, la = t.unstable_NormalPriority, ua = {
		$$typeof: C,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function da() {
		return {
			controller: new sa(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function fa(e) {
		e.refCount--, e.refCount === 0 && ca(la, function() {
			e.controller.abort();
		});
	}
	var pa = null, ma = 0, ha = 0, ga = null;
	function _a(e, t) {
		if (pa === null) {
			var n = pa = [];
			ma = 0, ha = hd(), ga = {
				status: "pending",
				value: void 0,
				then: function(e) {
					n.push(e);
				}
			};
		}
		return ma++, t.then(va, va), t;
	}
	function va() {
		if (--ma === 0 && pa !== null) {
			ga !== null && (ga.status = "fulfilled");
			var e = pa;
			pa = null, ha = 0, ga = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function ya(e, t) {
		var n = [], r = {
			status: "pending",
			value: null,
			reason: null,
			then: function(e) {
				n.push(e);
			}
		};
		return e.then(function() {
			r.status = "fulfilled", r.value = t;
			for (var e = 0; e < n.length; e++) (0, n[e])(t);
		}, function(e) {
			for (r.status = "rejected", r.reason = e, e = 0; e < n.length; e++) (0, n[e])(void 0);
		}), r;
	}
	var ba = D.S;
	D.S = function(e, t) {
		au = Pe(), typeof t == "object" && t && typeof t.then == "function" && _a(e, t), ba !== null && ba(e, t);
	};
	var xa = fe(null);
	function Sa() {
		var e = xa.current;
		return e === null ? V.pooledCache : e;
	}
	function Ca(e, t) {
		t === null ? k(xa, xa.current) : k(xa, t.pool);
	}
	function wa() {
		var e = Sa();
		return e === null ? null : {
			parent: ua._currentValue,
			pool: e
		};
	}
	var Ta = Error(i(460)), Ea = Error(i(474)), Da = Error(i(542)), Oa = { then: function() {} };
	function ka(e) {
		return e = e.status, e === "fulfilled" || e === "rejected";
	}
	function Aa(e, t, n) {
		switch (n = e[n], n === void 0 ? e.push(t) : n !== t && (t.then(M, M), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, Pa(e), e;
			default:
				if (typeof t.status == "string") t.then(M, M);
				else {
					if (e = V, e !== null && 100 < e.shellSuspendCounter) throw Error(i(482));
					e = t, e.status = "pending", e.then(function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "fulfilled", n.value = e;
						}
					}, function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "rejected", n.reason = e;
						}
					});
				}
				switch (t.status) {
					case "fulfilled": return t.value;
					case "rejected": throw e = t.reason, Pa(e), e;
				}
				throw Ma = t, Ta;
		}
	}
	function ja(e) {
		try {
			var t = e._init;
			return t(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (Ma = e, Ta) : e;
		}
	}
	var Ma = null;
	function Na() {
		if (Ma === null) throw Error(i(459));
		var e = Ma;
		return Ma = null, e;
	}
	function Pa(e) {
		if (e === Ta || e === Da) throw Error(i(483));
	}
	var Fa = null, Ia = 0;
	function La(e) {
		var t = Ia;
		return Ia += 1, Fa === null && (Fa = []), Aa(Fa, e, t);
	}
	function Ra(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function za(e, t) {
		throw t.$$typeof === g ? Error(i(525)) : (e = Object.prototype.toString.call(t), Error(i(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function Ba(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function r(e) {
			for (var t = /* @__PURE__ */ new Map(); e !== null;) e.key === null ? t.set(e.index, e) : t.set(e.key, e), e = e.sibling;
			return t;
		}
		function a(e, t) {
			return e = mi(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 67108866, n) : (r = r.index, r < n ? (t.flags |= 67108866, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 67108866), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = vi(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === y ? d(e, t, n.props.children, r, n.key) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === ne && ja(i) === t.type) ? (t = a(t, n.props), Ra(t, n), t.return = e, t) : (t = gi(n.type, n.key, n.props, null, e.mode, r), Ra(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = bi(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = _i(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = vi("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case _: return n = gi(t.type, t.key, t.props, null, e.mode, n), Ra(n, t), n.return = e, n;
					case v: return t = bi(t, e.mode, n), t.return = e, t;
					case ne: return t = ja(t), f(e, t, n);
				}
				if (E(t) || oe(t)) return t = _i(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, La(t), n);
				if (t.$$typeof === C) return f(e, aa(e, t), n);
				za(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number" || typeof n == "bigint") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case _: return n.key === i ? l(e, t, n, r) : null;
					case v: return n.key === i ? u(e, t, n, r) : null;
					case ne: return n = ja(n), p(e, t, n, r);
				}
				if (E(n) || oe(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, La(n), r);
				if (n.$$typeof === C) return p(e, t, aa(e, n), r);
				za(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case _: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case v: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case ne: return r = ja(r), m(e, t, n, r, i);
				}
				if (E(r) || oe(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return m(e, t, n, La(r), i);
				if (r.$$typeof === C) return m(e, t, n, aa(t, r), i);
				za(t, r);
			}
			return null;
		}
		function h(i, a, s, c) {
			for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
				d.index > h ? (g = d, d = null) : g = d.sibling;
				var _ = p(i, d, s[h], c);
				if (_ === null) {
					d === null && (d = g);
					break;
				}
				e && d && _.alternate === null && t(i, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g;
			}
			if (h === s.length) return n(i, d), I && Mi(i, h), l;
			if (d === null) {
				for (; h < s.length; h++) d = f(i, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
				return I && Mi(i, h), l;
			}
			for (d = r(d); h < s.length; h++) g = m(d, i, h, s[h], c), g !== null && (e && g.alternate !== null && d.delete(g.key === null ? h : g.key), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
			return e && d.forEach(function(e) {
				return t(i, e);
			}), I && Mi(i, h), l;
		}
		function g(a, s, c, l) {
			if (c == null) throw Error(i(151));
			for (var u = null, d = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
				h.index > g ? (_ = h, h = null) : _ = h.sibling;
				var y = p(a, h, v.value, l);
				if (y === null) {
					h === null && (h = _);
					break;
				}
				e && h && y.alternate === null && t(a, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _;
			}
			if (v.done) return n(a, h), I && Mi(a, g), u;
			if (h === null) {
				for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
				return I && Mi(a, g), u;
			}
			for (h = r(h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && v.alternate !== null && h.delete(v.key === null ? g : v.key), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
			return e && h.forEach(function(e) {
				return t(a, e);
			}), I && Mi(a, g), u;
		}
		function b(e, r, o, c) {
			if (typeof o == "object" && o && o.type === y && o.key === null && (o = o.props.children), typeof o == "object" && o) {
				switch (o.$$typeof) {
					case _:
						a: {
							for (var l = o.key; r !== null;) {
								if (r.key === l) {
									if (l = o.type, l === y) {
										if (r.tag === 7) {
											n(e, r.sibling), c = a(r, o.props.children), c.return = e, e = c;
											break a;
										}
									} else if (r.elementType === l || typeof l == "object" && l && l.$$typeof === ne && ja(l) === r.type) {
										n(e, r.sibling), c = a(r, o.props), Ra(c, o), c.return = e, e = c;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							o.type === y ? (c = _i(o.props.children, e.mode, c, o.key), c.return = e, e = c) : (c = gi(o.type, o.key, o.props, null, e.mode, c), Ra(c, o), c.return = e, e = c);
						}
						return s(e);
					case v:
						a: {
							for (l = o.key; r !== null;) {
								if (r.key === l) {
									if (r.tag === 4 && r.stateNode.containerInfo === o.containerInfo && r.stateNode.implementation === o.implementation) {
										n(e, r.sibling), c = a(r, o.children || []), c.return = e, e = c;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							c = bi(o, e.mode, c), c.return = e, e = c;
						}
						return s(e);
					case ne: return o = ja(o), b(e, r, o, c);
				}
				if (E(o)) return h(e, r, o, c);
				if (oe(o)) {
					if (l = oe(o), typeof l != "function") throw Error(i(150));
					return o = l.call(o), g(e, r, o, c);
				}
				if (typeof o.then == "function") return b(e, r, La(o), c);
				if (o.$$typeof === C) return b(e, r, aa(e, o), c);
				za(e, o);
			}
			return typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint" ? (o = "" + o, r !== null && r.tag === 6 ? (n(e, r.sibling), c = a(r, o), c.return = e, e = c) : (n(e, r), c = vi(o, e.mode, c), c.return = e, e = c), s(e)) : n(e, r);
		}
		return function(e, t, n, r) {
			try {
				Ia = 0;
				var i = b(e, t, n, r);
				return Fa = null, i;
			} catch (t) {
				if (t === Ta || t === Da) throw t;
				var a = fi(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var Va = Ba(!0), Ha = Ba(!1), Ua = !1;
	function Wa(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function Ga(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function Ka(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function qa(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, B & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = li(e), ci(e, null, n), t;
		}
		return ai(e, r, t, n), li(e);
	}
	function Ja(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, ct(e, n);
		}
	}
	function Ya(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if (n = n.firstBaseUpdate, n !== null) {
				do {
					var o = {
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: null,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				callbacks: r.callbacks
			}, e.updateQueue = n;
		} else e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	var Xa = !1;
	function Za() {
		if (Xa) {
			var e = ga;
			if (e !== null) throw e;
		}
	}
	function Qa(e, t, n, r) {
		Xa = !1;
		var i = e.updateQueue;
		Ua = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var f = s.lane & -536870913, p = f !== s.lane;
				if (p ? (U & f) === f : (r & f) === f) {
					f !== 0 && f === ha && (Xa = !0), u !== null && (u = u.next = {
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: null,
						next: null
					});
					a: {
						var m = e, g = s;
						f = t;
						var _ = n;
						switch (g.tag) {
							case 1:
								if (m = g.payload, typeof m == "function") {
									d = m.call(_, d, f);
									break a;
								}
								d = m;
								break a;
							case 3: m.flags = m.flags & -65537 | 128;
							case 0:
								if (m = g.payload, f = typeof m == "function" ? m.call(_, d, f) : m, f == null) break a;
								d = h({}, d, f);
								break a;
							case 2: Ua = !0;
						}
					}
					f = s.callback, f !== null && (e.flags |= 64, p && (e.flags |= 8192), p = i.callbacks, p === null ? i.callbacks = [f] : p.push(f));
				} else p = {
					lane: f,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
				if (s = s.next, s === null) {
					if (s = i.shared.pending, s === null) break;
					p = s, s = p.next, p.next = null, i.lastBaseUpdate = p, i.shared.pending = null;
				}
			} while (1);
			u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, a === null && (i.shared.lanes = 0), Xl |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function $a(e, t) {
		if (typeof e != "function") throw Error(i(191, e));
		e.call(t);
	}
	function eo(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) $a(n[e], t);
	}
	var to = fe(null), no = fe(0);
	function ro(e, t) {
		e = Yl, k(no, e), k(to, t), Yl = e | t.baseLanes;
	}
	function io() {
		k(no, Yl), k(to, to.current);
	}
	function ao() {
		Yl = no.current, pe(to), pe(no);
	}
	var oo = fe(null), so = null;
	function co(e) {
		var t = e.alternate;
		k(mo, mo.current & 1), k(oo, e), so === null && (t === null || to.current !== null || t.memoizedState !== null) && (so = e);
	}
	function lo(e) {
		k(mo, mo.current), k(oo, e), so === null && (so = e);
	}
	function uo(e) {
		e.tag === 22 ? (k(mo, mo.current), k(oo, e), so === null && (so = e)) : fo(e);
	}
	function fo() {
		k(mo, mo.current), k(oo, oo.current);
	}
	function po(e) {
		pe(oo), so === e && (so = null), pe(mo);
	}
	var mo = fe(0);
	function ho(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && (n = n.dehydrated, n === null || lf(n) || uf(n))) return t;
			} else if (t.tag === 19 && (t.memoizedProps.revealOrder === "forwards" || t.memoizedProps.revealOrder === "backwards" || t.memoizedProps.revealOrder === "unstable_legacy-backwards" || t.memoizedProps.revealOrder === "together")) {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var go = 0, L = null, R = null, _o = null, vo = !1, yo = !1, bo = !1, xo = 0, So = 0, Co = null, wo = 0;
	function To() {
		throw Error(i(321));
	}
	function Eo(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!Er(e[n], t[n])) return !1;
		return !0;
	}
	function Do(e, t, n, r, i, a) {
		return go = a, L = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, D.H = e === null || e.memoizedState === null ? Ws : Gs, bo = !1, a = n(r, i), bo = !1, yo && (a = ko(t, n, r, i)), Oo(e), a;
	}
	function Oo(e) {
		D.H = Us;
		var t = R !== null && R.next !== null;
		if (go = 0, _o = R = L = null, vo = !1, So = 0, Co = null, t) throw Error(i(300));
		e === null || cc || (e = e.dependencies, e !== null && na(e) && (cc = !0));
	}
	function ko(e, t, n, r) {
		L = e;
		var a = 0;
		do {
			if (yo && (Co = null), So = 0, yo = !1, 25 <= a) throw Error(i(301));
			if (a += 1, _o = R = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			D.H = Ks, o = t(n, r);
		} while (yo);
		return o;
	}
	function Ao() {
		var e = D.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? Lo(t) : t, e = e.useState()[0], (R === null ? null : R.memoizedState) !== e && (L.flags |= 1024), t;
	}
	function jo() {
		var e = xo !== 0;
		return xo = 0, e;
	}
	function Mo(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function No(e) {
		if (vo) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			vo = !1;
		}
		go = 0, _o = R = L = null, yo = !1, So = xo = 0, Co = null;
	}
	function Po() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return _o === null ? L.memoizedState = _o = e : _o = _o.next = e, _o;
	}
	function Fo() {
		if (R === null) {
			var e = L.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = R.next;
		var t = _o === null ? L.memoizedState : _o.next;
		if (t !== null) _o = t, R = e;
		else {
			if (e === null) throw L.alternate === null ? Error(i(467)) : Error(i(310));
			R = e, e = {
				memoizedState: R.memoizedState,
				baseState: R.baseState,
				baseQueue: R.baseQueue,
				queue: R.queue,
				next: null
			}, _o === null ? L.memoizedState = _o = e : _o = _o.next = e;
		}
		return _o;
	}
	function Io() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function Lo(e) {
		var t = So;
		return So += 1, Co === null && (Co = []), e = Aa(Co, e, t), t = L, (_o === null ? t.memoizedState : _o.next) === null && (t = t.alternate, D.H = t === null || t.memoizedState === null ? Ws : Gs), e;
	}
	function Ro(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return Lo(e);
			if (e.$$typeof === C) return ia(e);
		}
		throw Error(i(438, String(e)));
	}
	function zo(e) {
		var t = null, n = L.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = L.alternate;
			r !== null && (r = r.updateQueue, r !== null && (r = r.memoCache, r != null && (t = {
				data: r.data.map(function(e) {
					return e.slice();
				}),
				index: 0
			})));
		}
		if (t ??= {
			data: [],
			index: 0
		}, n === null && (n = Io(), L.updateQueue = n), n.memoCache = t, n = t.data[t.index], n === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = ie;
		return t.index++, n;
	}
	function Bo(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function Vo(e) {
		return Ho(Fo(), R, e);
	}
	function Ho(e, t, n) {
		var r = e.queue;
		if (r === null) throw Error(i(311));
		r.lastRenderedReducer = n;
		var a = e.baseQueue, o = r.pending;
		if (o !== null) {
			if (a !== null) {
				var s = a.next;
				a.next = o.next, o.next = s;
			}
			t.baseQueue = a = o, r.pending = null;
		}
		if (o = e.baseState, a === null) e.memoizedState = o;
		else {
			t = a.next;
			var c = s = null, l = null, u = t, d = !1;
			do {
				var f = u.lane & -536870913;
				if (f === u.lane ? (go & f) === f : (U & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === ha && (d = !0);
					else if ((go & p) === p) {
						u = u.next, p === ha && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, L.lanes |= p, Xl |= p;
					f = u.action, bo && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, L.lanes |= f, Xl |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !Er(o, e.memoizedState) && (cc = !0, d && (n = ga, n !== null))) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return a === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function Uo(e) {
		var t = Fo(), n = t.queue;
		if (n === null) throw Error(i(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			Er(o, t.memoizedState) || (cc = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function Wo(e, t, n) {
		var r = L, a = Fo(), o = I;
		if (o) {
			if (n === void 0) throw Error(i(407));
			n = n();
		} else n = t();
		var s = !Er((R || a).memoizedState, n);
		if (s && (a.memoizedState = n, cc = !0), a = a.queue, hs(qo.bind(null, r, a, e), [e]), a.getSnapshot !== t || s || _o !== null && _o.memoizedState.tag & 1) {
			if (r.flags |= 2048, us(9, { destroy: void 0 }, Ko.bind(null, r, a, n, t), null), V === null) throw Error(i(349));
			o || go & 127 || Go(r, t, n);
		}
		return n;
	}
	function Go(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = L.updateQueue, t === null ? (t = Io(), L.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function Ko(e, t, n, r) {
		t.value = n, t.getSnapshot = r, Jo(t) && Yo(e);
	}
	function qo(e, t, n) {
		return n(function() {
			Jo(t) && Yo(e);
		});
	}
	function Jo(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !Er(e, n);
		} catch {
			return !0;
		}
	}
	function Yo(e) {
		var t = si(e, 2);
		t !== null && bu(t, e, 2);
	}
	function Xo(e) {
		var t = Po();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), bo) {
				Ge(!0);
				try {
					n();
				} finally {
					Ge(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Bo,
			lastRenderedState: e
		}, t;
	}
	function Zo(e, t, n, r) {
		return e.baseState = n, Ho(e, R, typeof r == "function" ? r : Bo);
	}
	function Qo(e, t, n, r, a) {
		if (Bs(e)) throw Error(i(485));
		if (e = t.action, e !== null) {
			var o = {
				payload: a,
				action: e,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(e) {
					o.listeners.push(e);
				}
			};
			D.T === null ? o.isTransition = !1 : n(!0), r(o), n = t.pending, n === null ? (o.next = t.pending = o, $o(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function $o(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = D.T, o = {};
			D.T = o;
			try {
				var s = n(i, r), c = D.S;
				c !== null && c(o, s), es(e, t, s);
			} catch (n) {
				ns(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), D.T = a;
			}
		} else try {
			a = n(i, r), es(e, t, a);
		} catch (n) {
			ns(e, t, n);
		}
	}
	function es(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			ts(e, t, n);
		}, function(n) {
			return ns(e, t, n);
		}) : ts(e, t, n);
	}
	function ts(e, t, n) {
		t.status = "fulfilled", t.value = n, rs(t), e.state = n, t = e.pending, t !== null && (n = t.next, n === t ? e.pending = null : (n = n.next, t.next = n, $o(e, n)));
	}
	function ns(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, rs(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function rs(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function is(e, t) {
		return t;
	}
	function as(e, t) {
		if (I) {
			var n = V.formState;
			if (n !== null) {
				a: {
					var r = L;
					if (I) {
						if (F) {
							b: {
								for (var i = F, a = zi; i.nodeType !== 8;) if (!a || (i = ff(i.nextSibling), i === null)) {
									i = null;
									break b;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								F = ff(i.nextSibling), r = i.data === "F!";
								break a;
							}
						}
						Vi(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = Po(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: is,
			lastRenderedState: t
		}, n.queue = r, n = Ls.bind(null, L, r), r.dispatch = n, r = Xo(!1), a = zs.bind(null, L, !1, r.queue), r = Po(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = Qo.bind(null, L, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function os(e) {
		return ss(Fo(), R, e);
	}
	function ss(e, t, n) {
		if (t = Ho(e, t, is)[0], e = Vo(Bo)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = Lo(t);
		} catch (e) {
			throw e === Ta ? Da : e;
		}
		else r = t;
		t = Fo();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (L.flags |= 2048, us(9, { destroy: void 0 }, cs.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function cs(e, t) {
		e.action = t;
	}
	function ls(e) {
		var t = Fo(), n = R;
		if (n !== null) return ss(t, n, e);
		Fo(), t = t.memoizedState, n = Fo();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function us(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, t = L.updateQueue, t === null && (t = Io(), L.updateQueue = t), n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function ds() {
		return Fo().memoizedState;
	}
	function fs(e, t, n, r) {
		var i = Po();
		L.flags |= e, i.memoizedState = us(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function ps(e, t, n, r) {
		var i = Fo();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		R !== null && r !== null && Eo(r, R.memoizedState.deps) ? i.memoizedState = us(t, a, n, r) : (L.flags |= e, i.memoizedState = us(1 | t, a, n, r));
	}
	function ms(e, t) {
		fs(8390656, 8, e, t);
	}
	function hs(e, t) {
		ps(2048, 8, e, t);
	}
	function gs(e) {
		L.flags |= 4;
		var t = L.updateQueue;
		if (t === null) t = Io(), L.updateQueue = t, t.events = [e];
		else {
			var n = t.events;
			n === null ? t.events = [e] : n.push(e);
		}
	}
	function _s(e) {
		var t = Fo().memoizedState;
		return gs({
			ref: t,
			nextImpl: e
		}), function() {
			if (B & 2) throw Error(i(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function vs(e, t) {
		return ps(4, 2, e, t);
	}
	function ys(e, t) {
		return ps(4, 4, e, t);
	}
	function bs(e, t) {
		if (typeof t == "function") {
			e = e();
			var n = t(e);
			return function() {
				typeof n == "function" ? n() : t(null);
			};
		}
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function xs(e, t, n) {
		n = n == null ? null : n.concat([e]), ps(4, 4, bs.bind(null, t, e), n);
	}
	function Ss() {}
	function Cs(e, t) {
		var n = Fo();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && Eo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function ws(e, t) {
		var n = Fo();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && Eo(t, r[1])) return r[0];
		if (r = e(), bo) {
			Ge(!0);
			try {
				e();
			} finally {
				Ge(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function Ts(e, t, n) {
		return n === void 0 || go & 1073741824 && !(U & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = yu(), L.lanes |= e, Xl |= e, n);
	}
	function Es(e, t, n, r) {
		return Er(n, t) ? n : to.current === null ? !(go & 42) || go & 1073741824 && !(U & 261930) ? (cc = !0, e.memoizedState = n) : (e = yu(), L.lanes |= e, Xl |= e, t) : (e = Ts(e, n, r), Er(e, t) || (cc = !0), e);
	}
	function Ds(e, t, n, r, i) {
		var a = O.p;
		O.p = a !== 0 && 8 > a ? a : 8;
		var o = D.T, s = {};
		D.T = s, zs(e, !1, t, n);
		try {
			var c = i(), l = D.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? Rs(e, t, ya(c, r), vu(e)) : Rs(e, t, r, vu(e));
		} catch (n) {
			Rs(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, vu());
		} finally {
			O.p = a, o !== null && s.types !== null && (o.types = s.types), D.T = o;
		}
	}
	function Os() {}
	function ks(e, t, n, r) {
		if (e.tag !== 5) throw Error(i(476));
		var a = As(e).queue;
		Ds(e, a, t, le, n === null ? Os : function() {
			return js(e), n(r);
		});
	}
	function As(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: le,
			baseState: le,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: Bo,
				lastRenderedState: le
			},
			next: null
		};
		var n = {};
		return t.next = {
			memoizedState: n,
			baseState: n,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: Bo,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, e = e.alternate, e !== null && (e.memoizedState = t), t;
	}
	function js(e) {
		var t = As(e);
		t.next === null && (t = e.alternate.memoizedState), Rs(e, t.next.queue, {}, vu());
	}
	function Ms() {
		return ia($f);
	}
	function Ns() {
		return Fo().memoizedState;
	}
	function Ps() {
		return Fo().memoizedState;
	}
	function Fs(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = vu();
					e = Ka(n);
					var r = qa(t, e, n);
					r !== null && (bu(r, t, n), Ja(r, t, n)), t = { cache: da() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function Is(e, t, n) {
		var r = vu();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, Bs(e) ? Vs(t, n) : (n = oi(e, t, n, r), n !== null && (bu(n, e, r), Hs(n, t, r)));
	}
	function Ls(e, t, n) {
		Rs(e, t, n, vu());
	}
	function Rs(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (Bs(e)) Vs(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, Er(s, o)) return ai(e, t, i, 0), V === null && ii(), !1;
			} catch {}
			if (n = oi(e, t, i, r), n !== null) return bu(n, e, r), Hs(n, t, r), !0;
		}
		return !1;
	}
	function zs(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: hd(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, Bs(e)) {
			if (t) throw Error(i(479));
		} else t = oi(e, n, r, 2), t !== null && bu(t, e, 2);
	}
	function Bs(e) {
		var t = e.alternate;
		return e === L || t !== null && t === L;
	}
	function Vs(e, t) {
		yo = vo = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function Hs(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, ct(e, n);
		}
	}
	var Us = {
		readContext: ia,
		use: Ro,
		useCallback: To,
		useContext: To,
		useEffect: To,
		useImperativeHandle: To,
		useLayoutEffect: To,
		useInsertionEffect: To,
		useMemo: To,
		useReducer: To,
		useRef: To,
		useState: To,
		useDebugValue: To,
		useDeferredValue: To,
		useTransition: To,
		useSyncExternalStore: To,
		useId: To,
		useHostTransitionStatus: To,
		useFormState: To,
		useActionState: To,
		useOptimistic: To,
		useMemoCache: To,
		useCacheRefresh: To
	};
	Us.useEffectEvent = To;
	var Ws = {
		readContext: ia,
		use: Ro,
		useCallback: function(e, t) {
			return Po().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: ia,
		useEffect: ms,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), fs(4194308, 4, bs.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return fs(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			fs(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = Po();
			t = t === void 0 ? null : t;
			var r = e();
			if (bo) {
				Ge(!0);
				try {
					e();
				} finally {
					Ge(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = Po();
			if (n !== void 0) {
				var i = n(t);
				if (bo) {
					Ge(!0);
					try {
						n(t);
					} finally {
						Ge(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = Is.bind(null, L, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = Po();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = Xo(e);
			var t = e.queue, n = Ls.bind(null, L, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: Ss,
		useDeferredValue: function(e, t) {
			return Ts(Po(), e, t);
		},
		useTransition: function() {
			var e = Xo(!1);
			return e = Ds.bind(null, L, e.queue, !0, !1), Po().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = L, a = Po();
			if (I) {
				if (n === void 0) throw Error(i(407));
				n = n();
			} else {
				if (n = t(), V === null) throw Error(i(349));
				U & 127 || Go(r, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, ms(qo.bind(null, r, o, e), [e]), r.flags |= 2048, us(9, { destroy: void 0 }, Ko.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = Po(), t = V.identifierPrefix;
			if (I) {
				var n = ji, r = Ai;
				n = (r & ~(1 << 32 - Ke(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = xo++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = wo++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: Ms,
		useFormState: as,
		useActionState: as,
		useOptimistic: function(e) {
			var t = Po();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = zs.bind(null, L, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: zo,
		useCacheRefresh: function() {
			return Po().memoizedState = Fs.bind(null, L);
		},
		useEffectEvent: function(e) {
			var t = Po(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (B & 2) throw Error(i(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, Gs = {
		readContext: ia,
		use: Ro,
		useCallback: Cs,
		useContext: ia,
		useEffect: hs,
		useImperativeHandle: xs,
		useInsertionEffect: vs,
		useLayoutEffect: ys,
		useMemo: ws,
		useReducer: Vo,
		useRef: ds,
		useState: function() {
			return Vo(Bo);
		},
		useDebugValue: Ss,
		useDeferredValue: function(e, t) {
			return Es(Fo(), R.memoizedState, e, t);
		},
		useTransition: function() {
			var e = Vo(Bo)[0], t = Fo().memoizedState;
			return [typeof e == "boolean" ? e : Lo(e), t];
		},
		useSyncExternalStore: Wo,
		useId: Ns,
		useHostTransitionStatus: Ms,
		useFormState: os,
		useActionState: os,
		useOptimistic: function(e, t) {
			return Zo(Fo(), R, e, t);
		},
		useMemoCache: zo,
		useCacheRefresh: Ps
	};
	Gs.useEffectEvent = _s;
	var Ks = {
		readContext: ia,
		use: Ro,
		useCallback: Cs,
		useContext: ia,
		useEffect: hs,
		useImperativeHandle: xs,
		useInsertionEffect: vs,
		useLayoutEffect: ys,
		useMemo: ws,
		useReducer: Uo,
		useRef: ds,
		useState: function() {
			return Uo(Bo);
		},
		useDebugValue: Ss,
		useDeferredValue: function(e, t) {
			var n = Fo();
			return R === null ? Ts(n, e, t) : Es(n, R.memoizedState, e, t);
		},
		useTransition: function() {
			var e = Uo(Bo)[0], t = Fo().memoizedState;
			return [typeof e == "boolean" ? e : Lo(e), t];
		},
		useSyncExternalStore: Wo,
		useId: Ns,
		useHostTransitionStatus: Ms,
		useFormState: ls,
		useActionState: ls,
		useOptimistic: function(e, t) {
			var n = Fo();
			return R === null ? (n.baseState = e, [e, n.queue.dispatch]) : Zo(n, R, e, t);
		},
		useMemoCache: zo,
		useCacheRefresh: Ps
	};
	Ks.useEffectEvent = _s;
	function qs(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : h({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var Js = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = vu(), i = Ka(r);
			i.payload = t, n != null && (i.callback = n), t = qa(e, i, r), t !== null && (bu(t, e, r), Ja(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = vu(), i = Ka(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), t = qa(e, i, r), t !== null && (bu(t, e, r), Ja(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = vu(), r = Ka(n);
			r.tag = 2, t != null && (r.callback = t), t = qa(e, r, n), t !== null && (bu(t, e, n), Ja(t, e, n));
		}
	};
	function Ys(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Dr(n, r) || !Dr(i, a) : !0;
	}
	function Xs(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && Js.enqueueReplaceState(t, t.state, null);
	}
	function Zs(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = h({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function Qs(e) {
		ei(e);
	}
	function $s(e) {
		console.error(e);
	}
	function ec(e) {
		ei(e);
	}
	function tc(e, t) {
		try {
			var n = e.onUncaughtError;
			n(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function nc(e, t, n) {
		try {
			var r = e.onCaughtError;
			r(n.value, {
				componentStack: n.stack,
				errorBoundary: t.tag === 1 ? t.stateNode : null
			});
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function rc(e, t, n) {
		return n = Ka(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			tc(e, t);
		}, n;
	}
	function ic(e) {
		return e = Ka(e), e.tag = 3, e;
	}
	function ac(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				nc(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			nc(t, n, r), typeof i != "function" && (cu === null ? cu = /* @__PURE__ */ new Set([this]) : cu.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function oc(e, t, n, r, a) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if (t = n.alternate, t !== null && ta(t, n, a, !0), n = oo.current, n !== null) {
				switch (n.tag) {
					case 31:
					case 13: return so === null ? Mu() : n.alternate === null && G === 0 && (G = 3), n.flags &= -257, n.flags |= 65536, n.lanes = a, r === Oa ? n.flags |= 16384 : (t = n.updateQueue, t === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), Xu(e, r, a)), !1;
					case 22: return n.flags |= 65536, r === Oa ? n.flags |= 16384 : (t = n.updateQueue, t === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue, n === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r)), Xu(e, r, a)), !1;
				}
				throw Error(i(435, n.tag));
			}
			return Xu(e, r, a), Mu(), !1;
		}
		if (I) return t = oo.current, t === null ? (r !== Bi && (t = Error(i(423), { cause: r }), qi(Si(t, n))), e = e.current.alternate, e.flags |= 65536, a &= -a, e.lanes |= a, r = Si(r, n), a = rc(e.stateNode, r, a), Ya(e, a), G !== 4 && (G = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = a, r !== Bi && (e = Error(i(422), { cause: r }), qi(Si(e, n)))), !1;
		var o = Error(i(520), { cause: r });
		if (o = Si(o, n), tu === null ? tu = [o] : tu.push(o), G !== 4 && (G = 2), t === null) return !0;
		r = Si(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = a & -a, n.lanes |= e, e = rc(n.stateNode, r, e), Ya(n, e), !1;
				case 1: if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (cu === null || !cu.has(o)))) return n.flags |= 65536, a &= -a, n.lanes |= a, a = ic(a), ac(a, e, n, r), Ya(n, a), !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var sc = Error(i(461)), cc = !1;
	function lc(e, t, n, r) {
		t.child = e === null ? Ha(t, null, n, r) : Va(t, e.child, n, r);
	}
	function uc(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return ra(t), r = Do(e, t, n, o, a, i), s = jo(), e !== null && !cc ? (Mo(e, t, i), Pc(e, t, i)) : (I && s && Pi(t), t.flags |= 1, lc(e, t, r, i), t.child);
	}
	function dc(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !pi(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, fc(e, t, a, r, i)) : (e = gi(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !Fc(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Dr : n, n(o, r) && e.ref === t.ref) return Pc(e, t, i);
		}
		return t.flags |= 1, e = mi(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function fc(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Dr(a, r) && e.ref === t.ref) {
				if (cc = !1, t.pendingProps = r = a, Fc(e, i)) e.flags & 131072 && (cc = !0);
				else return t.lanes = e.lanes, Pc(e, t, i);
			}
		}
		return bc(e, t, n, r, i);
	}
	function pc(e, t, n, r) {
		var i = r.children, a = e === null ? null : e.memoizedState;
		if (e === null && t.stateNode === null && (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), r.mode === "hidden") {
			if (t.flags & 128) {
				if (a = a === null ? n : a.baseLanes | n, e !== null) {
					for (r = t.child = e.child, i = 0; r !== null;) i = i | r.lanes | r.childLanes, r = r.sibling;
					r = i & ~a;
				} else r = 0, t.child = null;
				return hc(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && Ca(t, a === null ? null : a.cachePool), a === null ? io() : ro(t, a), uo(t);
			else return r = t.lanes = 536870912, hc(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && Ca(t, null), io(), fo(t)) : (Ca(t, a.cachePool), ro(t, a), fo(t), t.memoizedState = null);
		return lc(e, t, i, n), t.child;
	}
	function mc(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function hc(e, t, n, r, i) {
		var a = Sa();
		return a = a === null ? null : {
			parent: ua._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && Ca(t, null), io(), uo(t), e !== null && ta(e, t, r, !0), t.childLanes = i, null;
	}
	function gc(e, t) {
		return t = kc({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function _c(e, t, n) {
		return Va(t, e.child, null, n), e = gc(t, t.pendingProps), e.flags |= 2, po(t), t.memoizedState = null, e;
	}
	function vc(e, t, n) {
		var r = t.pendingProps, a = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (I) {
				if (r.mode === "hidden") return e = gc(t, r), t.lanes = 536870912, mc(null, e);
				if (lo(t), (e = F) ? (e = cf(e, zi), e = e !== null && e.data === "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: ki === null ? null : {
						id: Ai,
						overflow: ji
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = yi(e), n.return = t, t.child = n, Li = t, F = null)) : e = null, e === null) throw Vi(t);
				return t.lanes = 536870912, null;
			}
			return gc(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (lo(t), a) {
				if (t.flags & 256) t.flags &= -257, t = _c(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(i(558));
			} else if (cc || ta(e, t, n, !1), a = (n & e.childLanes) !== 0, cc || a) {
				if (r = V, r !== null && (s = lt(r, n), s !== 0 && s !== o.retryLane)) throw o.retryLane = s, si(e, s), bu(r, e, s), sc;
				Mu(), t = _c(e, t, n);
			} else e = o.treeContext, F = ff(s.nextSibling), Li = t, I = !0, Ri = null, zi = !1, e !== null && Ii(t, e), t = gc(t, r), t.flags |= 4096;
			return t;
		}
		return e = mi(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function yc(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(i(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function bc(e, t, n, r, i) {
		return ra(t), n = Do(e, t, n, r, void 0, i), r = jo(), e !== null && !cc ? (Mo(e, t, i), Pc(e, t, i)) : (I && r && Pi(t), t.flags |= 1, lc(e, t, n, i), t.child);
	}
	function xc(e, t, n, r, i, a) {
		return ra(t), t.updateQueue = null, n = ko(t, r, n, i), Oo(e), r = jo(), e !== null && !cc ? (Mo(e, t, a), Pc(e, t, a)) : (I && r && Pi(t), t.flags |= 1, lc(e, t, n, a), t.child);
	}
	function Sc(e, t, n, r, i) {
		if (ra(t), t.stateNode === null) {
			var a = ui, o = n.contextType;
			typeof o == "object" && o && (a = ia(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = Js, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, Wa(t), o = n.contextType, a.context = typeof o == "object" && o ? ia(o) : ui, a.state = t.memoizedState, o = n.getDerivedStateFromProps, typeof o == "function" && (qs(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && Js.enqueueReplaceState(a, a.state, null), Qa(t, r, a, i), Za(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = Zs(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = ui, typeof u == "object" && u && (o = ia(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && Xs(t, a, r, o), Ua = !1;
			var f = t.memoizedState;
			a.state = f, Qa(t, r, a, i), Za(), l = t.memoizedState, s || f !== l || Ua ? (typeof d == "function" && (qs(t, n, d, r), l = t.memoizedState), (c = Ua || Ys(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, Ga(e, t), o = t.memoizedProps, u = Zs(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = ui, typeof l == "object" && l && (c = ia(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && Xs(t, a, r, c), Ua = !1, f = t.memoizedState, a.state = f, Qa(t, r, a, i), Za();
			var p = t.memoizedState;
			o !== d || f !== p || Ua || e !== null && e.dependencies !== null && na(e.dependencies) ? (typeof s == "function" && (qs(t, n, s, r), p = t.memoizedState), (u = Ua || Ys(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && na(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, yc(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = Va(t, e.child, null, i), t.child = Va(t, null, n, i)) : lc(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = Pc(e, t, i), e;
	}
	function Cc(e, t, n, r) {
		return Gi(), t.flags |= 256, lc(e, t, n, r), t.child;
	}
	var wc = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function Tc(e) {
		return {
			baseLanes: e,
			cachePool: wa()
		};
	}
	function Ec(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= $l), e;
	}
	function Dc(e, t, n) {
		var r = t.pendingProps, a = !1, o = !!(t.flags & 128), s;
		if ((s = o) || (s = e !== null && e.memoizedState === null ? !1 : !!(mo.current & 2)), s && (a = !0, t.flags &= -129), s = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (I) {
				if (a ? co(t) : fo(t), (e = F) ? (e = cf(e, zi), e = e !== null && e.data !== "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: ki === null ? null : {
						id: Ai,
						overflow: ji
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = yi(e), n.return = t, t.child = n, Li = t, F = null)) : e = null, e === null) throw Vi(t);
				return uf(e) ? t.lanes = 32 : t.lanes = 536870912, null;
			}
			var c = r.children;
			return r = r.fallback, a ? (fo(t), a = t.mode, c = kc({
				mode: "hidden",
				children: c
			}, a), r = _i(r, a, n, null), c.return = t, r.return = t, c.sibling = r, t.child = c, r = t.child, r.memoizedState = Tc(n), r.childLanes = Ec(e, s, n), t.memoizedState = wc, mc(null, r)) : (co(t), Oc(t, c));
		}
		var l = e.memoizedState;
		if (l !== null && (c = l.dehydrated, c !== null)) {
			if (o) t.flags & 256 ? (co(t), t.flags &= -257, t = Ac(e, t, n)) : t.memoizedState === null ? (fo(t), c = r.fallback, a = t.mode, r = kc({
				mode: "visible",
				children: r.children
			}, a), c = _i(c, a, n, null), c.flags |= 2, r.return = t, c.return = t, r.sibling = c, t.child = r, Va(t, e.child, null, n), r = t.child, r.memoizedState = Tc(n), r.childLanes = Ec(e, s, n), t.memoizedState = wc, t = mc(null, r)) : (fo(t), t.child = e.child, t.flags |= 128, t = null);
			else if (co(t), uf(c)) {
				if (s = c.nextSibling && c.nextSibling.dataset, s) var u = s.dgst;
				s = u, r = Error(i(419)), r.stack = "", r.digest = s, qi({
					value: r,
					source: null,
					stack: null
				}), t = Ac(e, t, n);
			} else if (cc || ta(e, t, n, !1), s = (n & e.childLanes) !== 0, cc || s) {
				if (s = V, s !== null && (r = lt(s, n), r !== 0 && r !== l.retryLane)) throw l.retryLane = r, si(e, r), bu(s, e, r), sc;
				lf(c) || Mu(), t = Ac(e, t, n);
			} else lf(c) ? (t.flags |= 192, t.child = e.child, t = null) : (e = l.treeContext, F = ff(c.nextSibling), Li = t, I = !0, Ri = null, zi = !1, e !== null && Ii(t, e), t = Oc(t, r.children), t.flags |= 4096);
			return t;
		}
		return a ? (fo(t), c = r.fallback, a = t.mode, l = e.child, u = l.sibling, r = mi(l, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = l.subtreeFlags & 65011712, u === null ? (c = _i(c, a, n, null), c.flags |= 2) : c = mi(u, c), c.return = t, r.return = t, r.sibling = c, t.child = r, mc(null, r), r = t.child, c = e.child.memoizedState, c === null ? c = Tc(n) : (a = c.cachePool, a === null ? a = wa() : (l = ua._currentValue, a = a.parent === l ? a : {
			parent: l,
			pool: l
		}), c = {
			baseLanes: c.baseLanes | n,
			cachePool: a
		}), r.memoizedState = c, r.childLanes = Ec(e, s, n), t.memoizedState = wc, mc(e.child, r)) : (co(t), n = e.child, e = n.sibling, n = mi(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && (s = t.deletions, s === null ? (t.deletions = [e], t.flags |= 16) : s.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function Oc(e, t) {
		return t = kc({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function kc(e, t) {
		return e = fi(22, e, null, t), e.lanes = 0, e;
	}
	function Ac(e, t, n) {
		return Va(t, e.child, null, n), e = Oc(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function jc(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), $i(e.return, t, n);
	}
	function Mc(e, t, n, r, i, a) {
		var o = e.memoizedState;
		o === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i,
			treeForkCount: a
		} : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = i, o.treeForkCount = a);
	}
	function Nc(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = mo.current, s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, k(mo, o), lc(e, t, r, n), r = I ? Ei : 0, !s && e !== null && e.flags & 128) a: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && jc(e, n, t);
			else if (e.tag === 19) jc(e, n, t);
			else if (e.child !== null) {
				e.child.return = e, e = e.child;
				continue;
			}
			if (e === t) break a;
			for (; e.sibling === null;) {
				if (e.return === null || e.return === t) break a;
				e = e.return;
			}
			e.sibling.return = e.return, e = e.sibling;
		}
		switch (i) {
			case "forwards":
				for (n = t.child, i = null; n !== null;) e = n.alternate, e !== null && ho(e) === null && (i = n), n = n.sibling;
				n = i, n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), Mc(t, !1, i, n, a, r);
				break;
			case "backwards":
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && ho(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				Mc(t, !0, n, null, a, r);
				break;
			case "together":
				Mc(t, !1, null, null, void 0, r);
				break;
			default: t.memoizedState = null;
		}
		return t.child;
	}
	function Pc(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), Xl |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if (ta(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(i(153));
		if (t.child !== null) {
			for (e = t.child, n = mi(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = mi(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function Fc(e, t) {
		return (e.lanes & t) !== 0 || (e = e.dependencies, !!(e !== null && na(e)));
	}
	function Ic(e, t, n) {
		switch (t.tag) {
			case 3:
				ve(t, t.stateNode.containerInfo), Zi(t, ua, e.memoizedState.cache), Gi();
				break;
			case 27:
			case 5:
				be(t);
				break;
			case 4:
				ve(t, t.stateNode.containerInfo);
				break;
			case 10:
				Zi(t, t.type, t.memoizedProps.value);
				break;
			case 31:
				if (t.memoizedState !== null) return t.flags |= 128, lo(t), null;
				break;
			case 13:
				var r = t.memoizedState;
				if (r !== null) return r.dehydrated === null ? (n & t.child.childLanes) === 0 ? (co(t), e = Pc(e, t, n), e === null ? null : e.sibling) : Dc(e, t, n) : (co(t), t.flags |= 128, null);
				co(t);
				break;
			case 19:
				var i = !!(e.flags & 128);
				if (r = (n & t.childLanes) !== 0, r ||= (ta(e, t, n, !1), (n & t.childLanes) !== 0), i) {
					if (r) return Nc(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), k(mo, mo.current), r) break;
				return null;
			case 22: return t.lanes = 0, pc(e, t, n, t.pendingProps);
			case 24: Zi(t, ua, e.memoizedState.cache);
		}
		return Pc(e, t, n);
	}
	function Lc(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) cc = !0;
			else {
				if (!Fc(e, n) && !(t.flags & 128)) return cc = !1, Ic(e, t, n);
				cc = !!(e.flags & 131072);
			}
		} else cc = !1, I && t.flags & 1048576 && Ni(t, Ei, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				a: {
					var r = t.pendingProps;
					if (e = ja(t.elementType), t.type = e, typeof e == "function") pi(e) ? (r = Zs(e, r), t.tag = 1, t = Sc(null, t, e, r, n)) : (t.tag = 0, t = bc(null, t, e, r, n));
					else {
						if (e != null) {
							var a = e.$$typeof;
							if (a === w) {
								t.tag = 11, t = uc(null, t, e, r, n);
								break a;
							}
							if (a === te) {
								t.tag = 14, t = dc(null, t, e, r, n);
								break a;
							}
						}
						throw t = ce(e) || e, Error(i(306, t, ""));
					}
				}
				return t;
			case 0: return bc(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, a = Zs(r, t.pendingProps), Sc(e, t, r, a, n);
			case 3:
				a: {
					if (ve(t, t.stateNode.containerInfo), e === null) throw Error(i(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					a = o.element, Ga(e, t), Qa(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, Zi(t, ua, r), r !== o.cache && ea(t, [ua], n, !0), Za(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = Cc(e, t, r, n);
							break a;
						}
						if (r !== a) {
							a = Si(Error(i(424)), t), qi(a), t = Cc(e, t, r, n);
							break a;
						}
						switch (e = t.stateNode.containerInfo, e.nodeType) {
							case 9:
								e = e.body;
								break;
							default: e = e.nodeName === "HTML" ? e.ownerDocument.body : e;
						}
						for (F = ff(e.firstChild), Li = t, I = !0, Ri = null, zi = !0, n = Ha(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 4096, n = n.sibling;
					} else {
						if (Gi(), r === a) {
							t = Pc(e, t, n);
							break a;
						}
						lc(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return yc(e, t), e === null ? (n = Nf(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : I || (n = t.type, e = t.pendingProps, r = Wd(ge.current).createElement(n), r[ht] = t, r[gt] = e, Rd(r, n, e), Ot(r), t.stateNode = r) : t.memoizedState = Nf(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return be(t), e === null && I && (r = t.stateNode = gf(t.type, t.pendingProps, ge.current), Li = t, zi = !0, a = F, tf(t.type) ? (pf = a, F = ff(r.firstChild)) : F = a), lc(e, t, t.pendingProps.children, n), yc(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && I && ((a = r = F) && (r = of(r, t.type, t.pendingProps, zi), r === null ? a = !1 : (t.stateNode = r, Li = t, F = ff(r.firstChild), zi = !1, a = !0)), a || Vi(t)), be(t), a = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, qd(a, o) ? r = null : s !== null && qd(a, s) && (t.flags |= 32), t.memoizedState !== null && (a = Do(e, t, Ao, null, null, n), $f._currentValue = a), yc(e, t), lc(e, t, r, n), t.child;
			case 6: return e === null && I && ((e = n = F) && (n = sf(n, t.pendingProps, zi), n === null ? e = !1 : (t.stateNode = n, Li = t, F = null, e = !0)), e || Vi(t)), null;
			case 13: return Dc(e, t, n);
			case 4: return ve(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = Va(t, null, r, n) : lc(e, t, r, n), t.child;
			case 11: return uc(e, t, t.type, t.pendingProps, n);
			case 7: return lc(e, t, t.pendingProps, n), t.child;
			case 8: return lc(e, t, t.pendingProps.children, n), t.child;
			case 12: return lc(e, t, t.pendingProps.children, n), t.child;
			case 10: return r = t.pendingProps, Zi(t, t.type, r.value), lc(e, t, r.children, n), t.child;
			case 9: return a = t.type._context, r = t.pendingProps.children, ra(t), a = ia(a), r = r(a), t.flags |= 1, lc(e, t, r, n), t.child;
			case 14: return dc(e, t, t.type, t.pendingProps, n);
			case 15: return fc(e, t, t.type, t.pendingProps, n);
			case 19: return Nc(e, t, n);
			case 31: return vc(e, t, n);
			case 22: return pc(e, t, n, t.pendingProps);
			case 24: return ra(t), r = ia(ua), e === null ? (a = Sa(), a === null && (a = V, o = da(), a.pooledCache = o, o.refCount++, o !== null && (a.pooledCacheLanes |= n), a = o), t.memoizedState = {
				parent: r,
				cache: a
			}, Wa(t), Zi(t, ua, a)) : ((e.lanes & n) !== 0 && (Ga(e, t), Qa(t, null, null, n), Za()), a = e.memoizedState, o = t.memoizedState, a.parent === r ? (r = o.cache, Zi(t, ua, r), r !== a.cache && ea(t, [ua], n, !0)) : (a = {
				parent: r,
				cache: r
			}, t.memoizedState = a, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = a), Zi(t, ua, r))), lc(e, t, t.pendingProps.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(i(156, t.tag));
	}
	function Rc(e) {
		e.flags |= 4;
	}
	function zc(e, t, n, r, i) {
		if ((t = !!(e.mode & 32)) && (t = !1), t) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (ku()) e.flags |= 8192;
				else throw Ma = Oa, Ea;
			}
		} else e.flags &= -16777217;
	}
	function Bc(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !Q(t)) {
			if (ku()) e.flags |= 8192;
			else throw Ma = Oa, Ea;
		}
	}
	function Vc(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : rt(), e.lanes |= t, eu |= t);
	}
	function Hc(e, t) {
		if (!I) switch (e.tailMode) {
			case "hidden":
				t = e.tail;
				for (var n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
				break;
			case "collapsed":
				n = e.tail;
				for (var r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
		}
	}
	function z(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 65011712, r |= i.flags & 65011712, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function Uc(e, t, n) {
		var r = t.pendingProps;
		switch (Fi(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return z(t), null;
			case 1: return z(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), Qi(ua), ye(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (Wi(t) ? Rc(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, Ki())), z(t), null;
			case 26:
				var a = t.type, o = t.memoizedState;
				return e === null ? (Rc(t), o === null ? (z(t), zc(t, a, null, r, n)) : (z(t), Bc(t, o))) : o ? o === e.memoizedState ? (z(t), t.flags &= -16777217) : (Rc(t), z(t), Bc(t, o)) : (e = e.memoizedProps, e !== r && Rc(t), z(t), zc(t, a, e, r, n)), null;
			case 27:
				if (xe(t), n = ge.current, a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && Rc(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return z(t), null;
					}
					e = me.current, Wi(t) ? Hi(t, e) : (e = gf(a, r, n), t.stateNode = e, Rc(t));
				}
				return z(t), null;
			case 5:
				if (xe(t), a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && Rc(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return z(t), null;
					}
					if (o = me.current, Wi(t)) Hi(t, o);
					else {
						var s = Wd(ge.current);
						switch (o) {
							case 1:
								o = s.createElementNS("http://www.w3.org/2000/svg", a);
								break;
							case 2:
								o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
								break;
							default: switch (a) {
								case "svg":
									o = s.createElementNS("http://www.w3.org/2000/svg", a);
									break;
								case "math":
									o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
									break;
								case "script":
									o = s.createElement("div"), o.innerHTML = "<script><\/script>", o = o.removeChild(o.firstChild);
									break;
								case "select":
									o = typeof r.is == "string" ? s.createElement("select", { is: r.is }) : s.createElement("select"), r.multiple ? o.multiple = !0 : r.size && (o.size = r.size);
									break;
								default: o = typeof r.is == "string" ? s.createElement(a, { is: r.is }) : s.createElement(a);
							}
						}
						o[ht] = t, o[gt] = r;
						a: for (s = t.child; s !== null;) {
							if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
							else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
								s.child.return = s, s = s.child;
								continue;
							}
							if (s === t) break a;
							for (; s.sibling === null;) {
								if (s.return === null || s.return === t) break a;
								s = s.return;
							}
							s.sibling.return = s.return, s = s.sibling;
						}
						t.stateNode = o;
						a: switch (Rd(o, a, r), a) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								r = !!r.autoFocus;
								break a;
							case "img":
								r = !0;
								break a;
							default: r = !1;
						}
						r && Rc(t);
					}
				}
				return z(t), zc(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && Rc(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(i(166));
					if (e = ge.current, Wi(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, a = Li, a !== null) switch (a.tag) {
							case 27:
							case 5: r = a.memoizedProps;
						}
						e[ht] = t, e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || Id(e.nodeValue, n)), e || Vi(t, !0);
					} else e = Wd(e).createTextNode(r), e[ht] = t, t.stateNode = e;
				}
				return z(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = Wi(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(i(318));
							if (e = t.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(557));
							e[ht] = t;
						} else Gi(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						z(t), e = !1;
					} else n = Ki(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (po(t), t) : (po(t), null);
					if (t.flags & 128) throw Error(i(558));
				}
				return z(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (a = Wi(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!a) throw Error(i(318));
							if (a = t.memoizedState, a = a === null ? null : a.dehydrated, !a) throw Error(i(317));
							a[ht] = t;
						} else Gi(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						z(t), a = !1;
					} else a = Ki(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = a), a = !0;
					if (!a) return t.flags & 256 ? (po(t), t) : (po(t), null);
				}
				return po(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, a = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (a = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== a && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), Vc(t, t.updateQueue), z(t), null);
			case 4: return ye(), e === null && Ed(t.stateNode.containerInfo), z(t), null;
			case 10: return Qi(t.type), z(t), null;
			case 19:
				if (pe(mo), r = t.memoizedState, r === null) return z(t), null;
				if (a = !!(t.flags & 128), o = r.rendering, o === null) {
					if (a) Hc(r, !1);
					else {
						if (G !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (o = ho(e), o !== null) {
								for (t.flags |= 128, Hc(r, !1), e = o.updateQueue, t.updateQueue = e, Vc(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) hi(n, e), n = n.sibling;
								return k(mo, mo.current & 1 | 2), I && Mi(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && Pe() > ou && (t.flags |= 128, a = !0, Hc(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!a) {
						if (e = ho(o), e !== null) {
							if (t.flags |= 128, a = !0, e = e.updateQueue, t.updateQueue = e, Vc(t, e), Hc(r, !0), r.tail === null && r.tailMode === "hidden" && !o.alternate && !I) return z(t), null;
						} else 2 * Pe() - r.renderingStartTime > ou && n !== 536870912 && (t.flags |= 128, a = !0, Hc(r, !1), t.lanes = 4194304);
					}
					r.isBackwards ? (o.sibling = t.child, t.child = o) : (e = r.last, e === null ? t.child = o : e.sibling = o, r.last = o);
				}
				return r.tail === null ? (z(t), null) : (e = r.tail, r.rendering = e, r.tail = e.sibling, r.renderingStartTime = Pe(), e.sibling = null, n = mo.current, k(mo, a ? n & 1 | 2 : n & 1), I && Mi(t, r.treeForkCount), e);
			case 22:
			case 23: return po(t), ao(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (z(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : z(t), n = t.updateQueue, n !== null && Vc(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && pe(xa), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), Qi(ua), z(t), null;
			case 25: return null;
			case 30: return null;
		}
		throw Error(i(156, t.tag));
	}
	function Wc(e, t) {
		switch (Fi(t), t.tag) {
			case 1: return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return Qi(ua), ye(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return xe(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (po(t), t.alternate === null) throw Error(i(340));
					Gi();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (po(t), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(i(340));
					Gi();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return pe(mo), null;
			case 4: return ye(), null;
			case 10: return Qi(t.type), null;
			case 22:
			case 23: return po(t), ao(), e !== null && pe(xa), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return Qi(ua), null;
			case 25: return null;
			default: return null;
		}
	}
	function Gc(e, t) {
		switch (Fi(t), t.tag) {
			case 3:
				Qi(ua), ye();
				break;
			case 26:
			case 27:
			case 5:
				xe(t);
				break;
			case 4:
				ye();
				break;
			case 31:
				t.memoizedState !== null && po(t);
				break;
			case 13:
				po(t);
				break;
			case 19:
				pe(mo);
				break;
			case 10:
				Qi(t.type);
				break;
			case 22:
			case 23:
				po(t), ao(), e !== null && pe(xa);
				break;
			case 24: Qi(ua);
		}
	}
	function Kc(e, t) {
		try {
			var n = t.updateQueue, r = n === null ? null : n.lastEffect;
			if (r !== null) {
				var i = r.next;
				n = i;
				do {
					if ((n.tag & e) === e) {
						r = void 0;
						var a = n.create, o = n.inst;
						r = a(), o.destroy = r;
					}
					n = n.next;
				} while (n !== i);
			}
		} catch (e) {
			K(t, t.return, e);
		}
	}
	function qc(e, t, n) {
		try {
			var r = t.updateQueue, i = r === null ? null : r.lastEffect;
			if (i !== null) {
				var a = i.next;
				r = a;
				do {
					if ((r.tag & e) === e) {
						var o = r.inst, s = o.destroy;
						if (s !== void 0) {
							o.destroy = void 0, i = t;
							var c = n, l = s;
							try {
								l();
							} catch (e) {
								K(i, c, e);
							}
						}
					}
					r = r.next;
				} while (r !== a);
			}
		} catch (e) {
			K(t, t.return, e);
		}
	}
	function Jc(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				eo(t, n);
			} catch (t) {
				K(e, e.return, t);
			}
		}
	}
	function Yc(e, t, n) {
		n.props = Zs(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			K(e, t, n);
		}
	}
	function Xc(e, t) {
		try {
			var n = e.ref;
			if (n !== null) {
				switch (e.tag) {
					case 26:
					case 27:
					case 5:
						var r = e.stateNode;
						break;
					case 30:
						r = e.stateNode;
						break;
					default: r = e.stateNode;
				}
				typeof n == "function" ? e.refCleanup = n(r) : n.current = r;
			}
		} catch (n) {
			K(e, t, n);
		}
	}
	function Zc(e, t) {
		var n = e.ref, r = e.refCleanup;
		if (n !== null) {
			if (typeof r == "function") try {
				r();
			} catch (n) {
				K(e, t, n);
			} finally {
				e.refCleanup = null, e = e.alternate, e != null && (e.refCleanup = null);
			}
			else if (typeof n == "function") try {
				n(null);
			} catch (n) {
				K(e, t, n);
			}
			else n.current = null;
		}
	}
	function Qc(e) {
		var t = e.type, n = e.memoizedProps, r = e.stateNode;
		try {
			a: switch (t) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					n.autoFocus && r.focus();
					break a;
				case "img": n.src ? r.src = n.src : n.srcSet && (r.srcset = n.srcSet);
			}
		} catch (t) {
			K(e, e.return, t);
		}
	}
	function $c(e, t, n) {
		try {
			var r = e.stateNode;
			zd(r, e.type, n, t), r[gt] = t;
		} catch (t) {
			K(e, e.return, t);
		}
	}
	function el(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && tf(e.type) || e.tag === 4;
	}
	function tl(e) {
		a: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || el(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && tf(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue a;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function nl(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(e, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n, t.appendChild(e), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = M));
		else if (r !== 4 && (r === 27 && tf(e.type) && (n = e.stateNode, t = null), e = e.child, e !== null)) for (nl(e, t, n), e = e.sibling; e !== null;) nl(e, t, n), e = e.sibling;
	}
	function rl(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
		else if (r !== 4 && (r === 27 && tf(e.type) && (n = e.stateNode), e = e.child, e !== null)) for (rl(e, t, n), e = e.sibling; e !== null;) rl(e, t, n), e = e.sibling;
	}
	function il(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			Rd(t, r, n), t[ht] = e, t[gt] = n;
		} catch (t) {
			K(e, e.return, t);
		}
	}
	var al = !1, ol = !1, sl = !1, cl = typeof WeakSet == "function" ? WeakSet : Set, ll = null;
	function ul(e, t) {
		if (e = e.containerInfo, Hd = cp, e = jr(e), Mr(e)) {
			if ("selectionStart" in e) var n = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else a: {
				n = (n = e.ownerDocument) && n.defaultView || window;
				var r = n.getSelection && n.getSelection();
				if (r && r.rangeCount !== 0) {
					n = r.anchorNode;
					var a = r.anchorOffset, o = r.focusNode;
					r = r.focusOffset;
					try {
						n.nodeType, o.nodeType;
					} catch {
						n = null;
						break a;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					b: for (;;) {
						for (var m; f !== n || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || r !== 0 && f.nodeType !== 3 || (l = s + r), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break b;
							if (p === n && ++u === a && (c = s), p === o && ++d === r && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					n = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else n = null;
			}
			n ||= {
				start: 0,
				end: 0
			};
		} else n = null;
		for (Ud = {
			focusedElem: e,
			selectionRange: n
		}, cp = !1, ll = t; ll !== null;) if (t = ll, e = t.child, t.subtreeFlags & 1028 && e !== null) e.return = t, ll = e;
		else for (; ll !== null;) {
			switch (t = ll, o = t.alternate, e = t.flags, t.tag) {
				case 0:
					if (e & 4 && (e = t.updateQueue, e = e === null ? null : e.events, e !== null)) for (n = 0; n < e.length; n++) a = e[n], a.ref.impl = a.nextImpl;
					break;
				case 11:
				case 15: break;
				case 1:
					if (e & 1024 && o !== null) {
						e = void 0, n = t, a = o.memoizedProps, o = o.memoizedState, r = n.stateNode;
						try {
							var h = Zs(n.type, a);
							e = r.getSnapshotBeforeUpdate(h, o), r.__reactInternalSnapshotBeforeUpdate = e;
						} catch (e) {
							K(n, n.return, e);
						}
					}
					break;
				case 3:
					if (e & 1024) {
						if (e = t.stateNode.containerInfo, n = e.nodeType, n === 9) af(e);
						else if (n === 1) switch (e.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								af(e);
								break;
							default: e.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				default: if (e & 1024) throw Error(i(163));
			}
			if (e = t.sibling, e !== null) {
				e.return = t.return, ll = e;
				break;
			}
			ll = t.return;
		}
	}
	function dl(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				El(e, n), r & 4 && Kc(5, n);
				break;
			case 1:
				if (El(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						K(n, n.return, e);
					}
					else {
						var i = Zs(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							K(n, n.return, e);
						}
					}
				}
				r & 64 && Jc(n), r & 512 && Xc(n, n.return);
				break;
			case 3:
				if (El(e, n), r & 64 && (e = n.updateQueue, e !== null)) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
							t = n.child.stateNode;
							break;
						case 1: t = n.child.stateNode;
					}
					try {
						eo(e, t);
					} catch (e) {
						K(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && il(n);
			case 26:
			case 5:
				El(e, n), t === null && r & 4 && Qc(n), r & 512 && Xc(n, n.return);
				break;
			case 12:
				El(e, n);
				break;
			case 31:
				El(e, n), r & 4 && _l(e, n);
				break;
			case 13:
				El(e, n), r & 4 && vl(e, n), r & 64 && (e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null && (n = $u.bind(null, n), df(e, n))));
				break;
			case 22:
				if (r = n.memoizedState !== null || al, !r) {
					t = t !== null && t.memoizedState !== null || ol, i = al;
					var a = ol;
					al = r, (ol = t) && !a ? Ol(e, n, !!(n.subtreeFlags & 8772)) : El(e, n), al = i, ol = a;
				}
				break;
			case 30: break;
			default: El(e, n);
		}
	}
	function fl(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, fl(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && Ct(t)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var pl = null, ml = !1;
	function hl(e, t, n) {
		for (n = n.child; n !== null;) gl(e, t, n), n = n.sibling;
	}
	function gl(e, t, n) {
		if (We && typeof We.onCommitFiberUnmount == "function") try {
			We.onCommitFiberUnmount(Ue, n);
		} catch {}
		switch (n.tag) {
			case 26:
				ol || Zc(n, t), hl(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && (n = n.stateNode, n.parentNode.removeChild(n));
				break;
			case 27:
				ol || Zc(n, t);
				var r = pl, i = ml;
				tf(n.type) && (pl = n.stateNode, ml = !1), hl(e, t, n), _f(n.stateNode), pl = r, ml = i;
				break;
			case 5: ol || Zc(n, t);
			case 6:
				if (r = pl, i = ml, pl = null, hl(e, t, n), pl = r, ml = i, pl !== null) {
					if (ml) try {
						(pl.nodeType === 9 ? pl.body : pl.nodeName === "HTML" ? pl.ownerDocument.body : pl).removeChild(n.stateNode);
					} catch (e) {
						K(n, t, e);
					}
					else try {
						pl.removeChild(n.stateNode);
					} catch (e) {
						K(n, t, e);
					}
				}
				break;
			case 18:
				pl !== null && (ml ? (e = pl, nf(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), Np(e)) : nf(pl, n.stateNode));
				break;
			case 4:
				r = pl, i = ml, pl = n.stateNode.containerInfo, ml = !0, hl(e, t, n), pl = r, ml = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				qc(2, n, t), ol || qc(4, n, t), hl(e, t, n);
				break;
			case 1:
				ol || (Zc(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function" && Yc(n, t, r)), hl(e, t, n);
				break;
			case 21:
				hl(e, t, n);
				break;
			case 22:
				ol = (r = ol) || n.memoizedState !== null, hl(e, t, n), ol = r;
				break;
			default: hl(e, t, n);
		}
	}
	function _l(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null))) {
			e = e.dehydrated;
			try {
				Np(e);
			} catch (e) {
				K(t, t.return, e);
			}
		}
	}
	function vl(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null && (e = e.dehydrated, e !== null)))) try {
			Np(e);
		} catch (e) {
			K(t, t.return, e);
		}
	}
	function yl(e) {
		switch (e.tag) {
			case 31:
			case 13:
			case 19:
				var t = e.stateNode;
				return t === null && (t = e.stateNode = new cl()), t;
			case 22: return e = e.stateNode, t = e._retryCache, t === null && (t = e._retryCache = new cl()), t;
			default: throw Error(i(435, e.tag));
		}
	}
	function bl(e, t) {
		var n = yl(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = ed.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function xl(e, t) {
		var n = t.deletions;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var a = n[r], o = e, s = t, c = s;
			a: for (; c !== null;) {
				switch (c.tag) {
					case 27:
						if (tf(c.type)) {
							pl = c.stateNode, ml = !1;
							break a;
						}
						break;
					case 5:
						pl = c.stateNode, ml = !1;
						break a;
					case 3:
					case 4:
						pl = c.stateNode.containerInfo, ml = !0;
						break a;
				}
				c = c.return;
			}
			if (pl === null) throw Error(i(160));
			gl(o, s, a), pl = null, ml = !1, o = a.alternate, o !== null && (o.return = null), a.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) Cl(t, e), t = t.sibling;
	}
	var Sl = null;
	function Cl(e, t) {
		var n = e.alternate, r = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				xl(t, e), wl(e), r & 4 && (qc(3, e, e.return), Kc(3, e), qc(5, e, e.return));
				break;
			case 1:
				xl(t, e), wl(e), r & 512 && (ol || n === null || Zc(n, n.return)), r & 64 && al && (e = e.updateQueue, e !== null && (r = e.callbacks, r !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? r : n.concat(r))));
				break;
			case 26:
				var a = Sl;
				if (xl(t, e), wl(e), r & 512 && (ol || n === null || Zc(n, n.return)), r & 4) {
					var o = n === null ? null : n.memoizedState;
					if (r = e.memoizedState, n === null) {
						if (r === null) {
							if (e.stateNode === null) {
								a: {
									r = e.type, n = e.memoizedProps, a = a.ownerDocument || a;
									b: switch (r) {
										case "title":
											o = a.getElementsByTagName("title")[0], (!o || o[St] || o[ht] || o.namespaceURI === "http://www.w3.org/2000/svg" || o.hasAttribute("itemprop")) && (o = a.createElement(r), a.head.insertBefore(o, a.querySelector("head > title"))), Rd(o, r, n), o[ht] = e, Ot(o), r = o;
											break a;
										case "link":
											var s = Wf("link", "href", a).get(r + (n.href || ""));
											if (s) {
												for (var c = 0; c < s.length; c++) if (o = s[c], o.getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && o.getAttribute("rel") === (n.rel == null ? null : n.rel) && o.getAttribute("title") === (n.title == null ? null : n.title) && o.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
													s.splice(c, 1);
													break b;
												}
											}
											o = a.createElement(r), Rd(o, r, n), a.head.appendChild(o);
											break;
										case "meta":
											if (s = Wf("meta", "content", a).get(r + (n.content || ""))) {
												for (c = 0; c < s.length; c++) if (o = s[c], o.getAttribute("content") === (n.content == null ? null : "" + n.content) && o.getAttribute("name") === (n.name == null ? null : n.name) && o.getAttribute("property") === (n.property == null ? null : n.property) && o.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && o.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
													s.splice(c, 1);
													break b;
												}
											}
											o = a.createElement(r), Rd(o, r, n), a.head.appendChild(o);
											break;
										default: throw Error(i(468, r));
									}
									o[ht] = e, Ot(o), r = o;
								}
								e.stateNode = r;
							} else Gf(a, e.type, e.stateNode);
						} else e.stateNode = Bf(a, r, e.memoizedProps);
					} else o === r ? r === null && e.stateNode !== null && $c(e, e.memoizedProps, n.memoizedProps) : (o === null ? n.stateNode !== null && (n = n.stateNode, n.parentNode.removeChild(n)) : o.count--, r === null ? Gf(a, e.type, e.stateNode) : Bf(a, r, e.memoizedProps));
				}
				break;
			case 27:
				xl(t, e), wl(e), r & 512 && (ol || n === null || Zc(n, n.return)), n !== null && r & 4 && $c(e, e.memoizedProps, n.memoizedProps);
				break;
			case 5:
				if (xl(t, e), wl(e), r & 512 && (ol || n === null || Zc(n, n.return)), e.flags & 32) {
					a = e.stateNode;
					try {
						$t(a, "");
					} catch (t) {
						K(e, e.return, t);
					}
				}
				r & 4 && e.stateNode != null && (a = e.memoizedProps, $c(e, a, n === null ? a : n.memoizedProps)), r & 1024 && (sl = !0);
				break;
			case 6:
				if (xl(t, e), wl(e), r & 4) {
					if (e.stateNode === null) throw Error(i(162));
					r = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = r;
					} catch (t) {
						K(e, e.return, t);
					}
				}
				break;
			case 3:
				if (X = null, a = Sl, Sl = bf(t.containerInfo), xl(t, e), Sl = a, wl(e), r & 4 && n !== null && n.memoizedState.isDehydrated) try {
					Np(t.containerInfo);
				} catch (t) {
					K(e, e.return, t);
				}
				sl && (sl = !1, Tl(e));
				break;
			case 4:
				r = Sl, Sl = bf(e.stateNode.containerInfo), xl(t, e), wl(e), Sl = r;
				break;
			case 12:
				xl(t, e), wl(e);
				break;
			case 31:
				xl(t, e), wl(e), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, bl(e, r)));
				break;
			case 13:
				xl(t, e), wl(e), e.child.flags & 8192 && e.memoizedState !== null != (n !== null && n.memoizedState !== null) && (iu = Pe()), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, bl(e, r)));
				break;
			case 22:
				a = e.memoizedState !== null;
				var l = n !== null && n.memoizedState !== null, u = al, d = ol;
				if (al = u || a, ol = d || l, xl(t, e), ol = d, al = u, wl(e), r & 8192) a: for (t = e.stateNode, t._visibility = a ? t._visibility & -2 : t._visibility | 1, a && (n === null || l || al || ol || Dl(e)), n = null, t = e;;) {
					if (t.tag === 5 || t.tag === 26) {
						if (n === null) {
							l = n = t;
							try {
								if (o = l.stateNode, a) s = o.style, typeof s.setProperty == "function" ? s.setProperty("display", "none", "important") : s.display = "none";
								else {
									c = l.stateNode;
									var f = l.memoizedProps.style, p = f != null && f.hasOwnProperty("display") ? f.display : null;
									c.style.display = p == null || typeof p == "boolean" ? "" : ("" + p).trim();
								}
							} catch (e) {
								K(l, l.return, e);
							}
						}
					} else if (t.tag === 6) {
						if (n === null) {
							l = t;
							try {
								l.stateNode.nodeValue = a ? "" : l.memoizedProps;
							} catch (e) {
								K(l, l.return, e);
							}
						}
					} else if (t.tag === 18) {
						if (n === null) {
							l = t;
							try {
								var m = l.stateNode;
								a ? rf(m, !0) : rf(l.stateNode, !1);
							} catch (e) {
								K(l, l.return, e);
							}
						}
					} else if ((t.tag !== 22 && t.tag !== 23 || t.memoizedState === null || t === e) && t.child !== null) {
						t.child.return = t, t = t.child;
						continue;
					}
					if (t === e) break a;
					for (; t.sibling === null;) {
						if (t.return === null || t.return === e) break a;
						n === t && (n = null), t = t.return;
					}
					n === t && (n = null), t.sibling.return = t.return, t = t.sibling;
				}
				r & 4 && (r = e.updateQueue, r !== null && (n = r.retryQueue, n !== null && (r.retryQueue = null, bl(e, n))));
				break;
			case 19:
				xl(t, e), wl(e), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, bl(e, r)));
				break;
			case 30: break;
			case 21: break;
			default: xl(t, e), wl(e);
		}
	}
	function wl(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (el(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				if (n == null) throw Error(i(160));
				switch (n.tag) {
					case 27:
						var a = n.stateNode;
						rl(e, tl(e), a);
						break;
					case 5:
						var o = n.stateNode;
						n.flags & 32 && ($t(o, ""), n.flags &= -33), rl(e, tl(e), o);
						break;
					case 3:
					case 4:
						var s = n.stateNode.containerInfo;
						nl(e, tl(e), s);
						break;
					default: throw Error(i(161));
				}
			} catch (t) {
				K(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function Tl(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			Tl(t), t.tag === 5 && t.flags & 1024 && t.stateNode.reset(), e = e.sibling;
		}
	}
	function El(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) dl(e, t.alternate, t), t = t.sibling;
	}
	function Dl(e) {
		for (e = e.child; e !== null;) {
			var t = e;
			switch (t.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					qc(4, t, t.return), Dl(t);
					break;
				case 1:
					Zc(t, t.return);
					var n = t.stateNode;
					typeof n.componentWillUnmount == "function" && Yc(t, t.return, n), Dl(t);
					break;
				case 27: _f(t.stateNode);
				case 26:
				case 5:
					Zc(t, t.return), Dl(t);
					break;
				case 22:
					t.memoizedState === null && Dl(t);
					break;
				case 30:
					Dl(t);
					break;
				default: Dl(t);
			}
			e = e.sibling;
		}
	}
	function Ol(e, t, n) {
		for (n &&= !!(t.subtreeFlags & 8772), t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags;
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Ol(i, a, n), Kc(4, a);
					break;
				case 1:
					if (Ol(i, a, n), r = a, i = r.stateNode, typeof i.componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						K(r, r.return, e);
					}
					if (r = a, i = r.updateQueue, i !== null) {
						var s = r.stateNode;
						try {
							var c = i.shared.hiddenCallbacks;
							if (c !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < c.length; i++) $a(c[i], s);
						} catch (e) {
							K(r, r.return, e);
						}
					}
					n && o & 64 && Jc(a), Xc(a, a.return);
					break;
				case 27: il(a);
				case 26:
				case 5:
					Ol(i, a, n), n && r === null && o & 4 && Qc(a), Xc(a, a.return);
					break;
				case 12:
					Ol(i, a, n);
					break;
				case 31:
					Ol(i, a, n), n && o & 4 && _l(i, a);
					break;
				case 13:
					Ol(i, a, n), n && o & 4 && vl(i, a);
					break;
				case 22:
					a.memoizedState === null && Ol(i, a, n), Xc(a, a.return);
					break;
				case 30: break;
				default: Ol(i, a, n);
			}
			t = t.sibling;
		}
	}
	function kl(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && fa(n));
	}
	function Al(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && fa(e));
	}
	function jl(e, t, n, r) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) Ml(e, t, n, r), t = t.sibling;
	}
	function Ml(e, t, n, r) {
		var i = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				jl(e, t, n, r), i & 2048 && Kc(9, t);
				break;
			case 1:
				jl(e, t, n, r);
				break;
			case 3:
				jl(e, t, n, r), i & 2048 && (e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && fa(e)));
				break;
			case 12:
				if (i & 2048) {
					jl(e, t, n, r), e = t.stateNode;
					try {
						var a = t.memoizedProps, o = a.id, s = a.onPostCommit;
						typeof s == "function" && s(o, t.alternate === null ? "mount" : "update", e.passiveEffectDuration, -0);
					} catch (e) {
						K(t, t.return, e);
					}
				} else jl(e, t, n, r);
				break;
			case 31:
				jl(e, t, n, r);
				break;
			case 13:
				jl(e, t, n, r);
				break;
			case 23: break;
			case 22:
				a = t.stateNode, o = t.alternate, t.memoizedState === null ? a._visibility & 2 ? jl(e, t, n, r) : (a._visibility |= 2, Nl(e, t, n, r, !!(t.subtreeFlags & 10256) || !1)) : a._visibility & 2 ? jl(e, t, n, r) : Pl(e, t), i & 2048 && kl(o, t);
				break;
			case 24:
				jl(e, t, n, r), i & 2048 && Al(t.alternate, t);
				break;
			default: jl(e, t, n, r);
		}
	}
	function Nl(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					Nl(a, o, s, c, i), Kc(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, Nl(a, o, s, c, i)) : u._visibility & 2 ? Nl(a, o, s, c, i) : Pl(a, o), i && l & 2048 && kl(o.alternate, o);
					break;
				case 24:
					Nl(a, o, s, c, i), i && l & 2048 && Al(o.alternate, o);
					break;
				default: Nl(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function Pl(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					Pl(n, r), i & 2048 && kl(r.alternate, r);
					break;
				case 24:
					Pl(n, r), i & 2048 && Al(r.alternate, r);
					break;
				default: Pl(n, r);
			}
			t = t.sibling;
		}
	}
	var Fl = 8192;
	function Il(e, t, n) {
		if (e.subtreeFlags & Fl) for (e = e.child; e !== null;) Ll(e, t, n), e = e.sibling;
	}
	function Ll(e, t, n) {
		switch (e.tag) {
			case 26:
				Il(e, t, n), e.flags & Fl && e.memoizedState !== null && Kf(n, Sl, e.memoizedState, e.memoizedProps);
				break;
			case 5:
				Il(e, t, n);
				break;
			case 3:
			case 4:
				var r = Sl;
				Sl = bf(e.stateNode.containerInfo), Il(e, t, n), Sl = r;
				break;
			case 22:
				e.memoizedState === null && (r = e.alternate, r !== null && r.memoizedState !== null ? (r = Fl, Fl = 16777216, Il(e, t, n), Fl = r) : Il(e, t, n));
				break;
			default: Il(e, t, n);
		}
	}
	function Rl(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child, e !== null)) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function zl(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				ll = r, Hl(r, e);
			}
			Rl(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) Bl(e), e = e.sibling;
	}
	function Bl(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				zl(e), e.flags & 2048 && qc(9, e, e.return);
				break;
			case 3:
				zl(e);
				break;
			case 12:
				zl(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, Vl(e)) : zl(e);
				break;
			default: zl(e);
		}
	}
	function Vl(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				ll = r, Hl(r, e);
			}
			Rl(e);
		}
		for (e = e.child; e !== null;) {
			switch (t = e, t.tag) {
				case 0:
				case 11:
				case 15:
					qc(8, t, t.return), Vl(t);
					break;
				case 22:
					n = t.stateNode, n._visibility & 2 && (n._visibility &= -3, Vl(t));
					break;
				default: Vl(t);
			}
			e = e.sibling;
		}
	}
	function Hl(e, t) {
		for (; ll !== null;) {
			var n = ll;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					qc(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: fa(n.memoizedState.cache);
			}
			if (r = n.child, r !== null) r.return = n, ll = r;
			else a: for (n = e; ll !== null;) {
				r = ll;
				var i = r.sibling, a = r.return;
				if (fl(r), r === n) {
					ll = null;
					break a;
				}
				if (i !== null) {
					i.return = a, ll = i;
					break a;
				}
				ll = a;
			}
		}
	}
	var Ul = {
		getCacheForType: function(e) {
			var t = ia(ua), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return ia(ua).controller.signal;
		}
	}, Wl = typeof WeakMap == "function" ? WeakMap : Map, B = 0, V = null, H = null, U = 0, W = 0, Gl = null, Kl = !1, ql = !1, Jl = !1, Yl = 0, G = 0, Xl = 0, Zl = 0, Ql = 0, $l = 0, eu = 0, tu = null, nu = null, ru = !1, iu = 0, au = 0, ou = Infinity, su = null, cu = null, lu = 0, uu = null, du = null, fu = 0, pu = 0, mu = null, hu = null, gu = 0, _u = null;
	function vu() {
		return B & 2 && U !== 0 ? U & -U : D.T === null ? ft() : hd();
	}
	function yu() {
		if ($l === 0) {
			if (!(U & 536870912) || I) {
				var e = Ze;
				Ze <<= 1, !(Ze & 3932160) && (Ze = 262144), $l = e;
			} else $l = 536870912;
		}
		return e = oo.current, e !== null && (e.flags |= 32), $l;
	}
	function bu(e, t, n) {
		(e === V && (W === 2 || W === 9) || e.cancelPendingCommit !== null) && (Du(e, 0), wu(e, U, $l, !1)), at(e, n), B & 2 && e === V || (e === V && (!(B & 2) && (Zl |= n), G === 4 && wu(e, U, $l, !1)), cd(e));
	}
	function xu(e, t, n) {
		if (B & 6) throw Error(i(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || tt(e, t), a = r ? Fu(e, t) : Nu(e, t, !0), o = r;
		do {
			if (a === 0) {
				ql && !r && wu(e, t, 0, !1);
				break;
			}
			if (n = e.current.alternate, o && !Cu(n)) a = Nu(e, t, !1), o = !1;
			else {
				if (a === 2) {
					if (o = t, e.errorRecoveryDisabledLanes & o) var s = 0;
					else s = e.pendingLanes & -536870913, s = s === 0 ? s & 536870912 ? 536870912 : 0 : s;
					if (s !== 0) {
						t = s;
						a: {
							var c = e;
							a = tu;
							var l = c.current.memoizedState.isDehydrated;
							if (l && (Du(c, s).flags |= 256), s = Nu(c, s, !1), s !== 2) {
								if (Jl && !l) {
									c.errorRecoveryDisabledLanes |= o, Zl |= o, a = 4;
									break a;
								}
								o = nu, nu = a, o !== null && (nu === null ? nu = o : nu.push.apply(nu, o));
							}
							a = s;
						}
						if (o = !1, a !== 2) continue;
					}
				}
				if (a === 1) {
					Du(e, 0), wu(e, t, 0, !0);
					break;
				}
				a: {
					switch (r = e, o = a, o) {
						case 0:
						case 1: throw Error(i(345));
						case 4: if ((t & 4194048) !== t) break;
						case 6:
							wu(r, t, $l, !Kl);
							break a;
						case 2:
							nu = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(i(329));
					}
					if ((t & 62914560) === t && (a = iu + 300 - Pe(), 10 < a)) {
						if (wu(r, t, $l, !Kl), et(r, 0, !0) !== 0) break a;
						fu = t, r.timeoutHandle = Xd(Su.bind(null, r, n, nu, su, ru, t, $l, Zl, eu, Kl, o, "Throttled", -0, 0), a);
						break a;
					}
					Su(r, n, nu, su, ru, t, $l, Zl, eu, Kl, o, null, -0, 0);
				}
				break;
			}
		} while (1);
		cd(e);
	}
	function Su(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		if (e.timeoutHandle = -1, d = t.subtreeFlags, d & 8192 || (d & 16785408) == 16785408) {
			d = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: M
			}, Ll(t, a, d);
			var m = (a & 62914560) === a ? iu - Pe() : (a & 4194048) === a ? au - Pe() : 0;
			if (m = Jf(d, m), m !== null) {
				fu = a, e.cancelPendingCommit = m(Hu.bind(null, e, t, a, n, r, i, o, s, c, u, d, null, f, p)), wu(e, a, o, !l);
				return;
			}
		}
		Hu(e, t, a, n, r, i, o, s, c);
	}
	function Cu(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue, n !== null && (n = n.stores, n !== null))) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!Er(a(), i)) return !1;
				} catch {
					return !1;
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function wu(e, t, n, r) {
		t &= ~Ql, t &= ~Zl, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - Ke(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && st(e, n, t);
	}
	function Tu() {
		return B & 6 ? !0 : (ld(0, !1), !1);
	}
	function Eu() {
		if (H !== null) {
			if (W === 0) var e = H.return;
			else e = H, Xi = Yi = null, No(e), Fa = null, Ia = 0, e = H;
			for (; e !== null;) Gc(e.alternate, e), e = e.return;
			H = null;
		}
	}
	function Du(e, t) {
		var n = e.timeoutHandle;
		n !== -1 && (e.timeoutHandle = -1, Zd(n)), n = e.cancelPendingCommit, n !== null && (e.cancelPendingCommit = null, n()), fu = 0, Eu(), V = e, H = n = mi(e.current, null), U = t, W = 0, Gl = null, Kl = !1, ql = tt(e, t), Jl = !1, eu = $l = Ql = Zl = Xl = G = 0, nu = tu = null, ru = !1, t & 8 && (t |= t & 32);
		var r = e.entangledLanes;
		if (r !== 0) for (e = e.entanglements, r &= t; 0 < r;) {
			var i = 31 - Ke(r), a = 1 << i;
			t |= e[i], r &= ~a;
		}
		return Yl = t, ii(), n;
	}
	function Ou(e, t) {
		L = null, D.H = Us, t === Ta || t === Da ? (t = Na(), W = 3) : t === Ea ? (t = Na(), W = 4) : W = t === sc ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, Gl = t, H === null && (G = 1, tc(e, Si(t, e.current)));
	}
	function ku() {
		var e = oo.current;
		return e === null ? !0 : (U & 4194048) === U ? so === null : (U & 62914560) === U || U & 536870912 ? e === so : !1;
	}
	function Au() {
		var e = D.H;
		return D.H = Us, e === null ? Us : e;
	}
	function ju() {
		var e = D.A;
		return D.A = Ul, e;
	}
	function Mu() {
		G = 4, Kl || (U & 4194048) !== U && oo.current !== null || (ql = !0), !(Xl & 134217727) && !(Zl & 134217727) || V === null || wu(V, U, $l, !1);
	}
	function Nu(e, t, n) {
		var r = B;
		B |= 2;
		var i = Au(), a = ju();
		(V !== e || U !== t) && (su = null, Du(e, t)), t = !1;
		var o = G;
		a: do
			try {
				if (W !== 0 && H !== null) {
					var s = H, c = Gl;
					switch (W) {
						case 8:
							Eu(), o = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							oo.current === null && (t = !0);
							var l = W;
							if (W = 0, Gl = null, zu(e, s, c, l), n && ql) {
								o = 0;
								break a;
							}
							break;
						default: l = W, W = 0, Gl = null, zu(e, s, c, l);
					}
				}
				Pu(), o = G;
				break;
			} catch (t) {
				Ou(e, t);
			}
		while (1);
		return t && e.shellSuspendCounter++, Xi = Yi = null, B = r, D.H = i, D.A = a, H === null && (V = null, U = 0, ii()), o;
	}
	function Pu() {
		for (; H !== null;) Lu(H);
	}
	function Fu(e, t) {
		var n = B;
		B |= 2;
		var r = Au(), a = ju();
		V !== e || U !== t ? (su = null, ou = Pe() + 500, Du(e, t)) : ql = tt(e, t);
		a: do
			try {
				if (W !== 0 && H !== null) {
					t = H;
					var o = Gl;
					b: switch (W) {
						case 1:
							W = 0, Gl = null, zu(e, t, o, 1);
							break;
						case 2:
						case 9:
							if (ka(o)) {
								W = 0, Gl = null, Ru(t);
								break;
							}
							t = function() {
								W !== 2 && W !== 9 || V !== e || (W = 7), cd(e);
							}, o.then(t, t);
							break a;
						case 3:
							W = 7;
							break a;
						case 4:
							W = 5;
							break a;
						case 7:
							ka(o) ? (W = 0, Gl = null, Ru(t)) : (W = 0, Gl = null, zu(e, t, o, 7));
							break;
						case 5:
							var s = null;
							switch (H.tag) {
								case 26: s = H.memoizedState;
								case 5:
								case 27:
									var c = H;
									if (s ? Q(s) : c.stateNode.complete) {
										W = 0, Gl = null;
										var l = c.sibling;
										if (l !== null) H = l;
										else {
											var u = c.return;
											u === null ? H = null : (H = u, Bu(u));
										}
										break b;
									}
							}
							W = 0, Gl = null, zu(e, t, o, 5);
							break;
						case 6:
							W = 0, Gl = null, zu(e, t, o, 6);
							break;
						case 8:
							Eu(), G = 6;
							break a;
						default: throw Error(i(462));
					}
				}
				Iu();
				break;
			} catch (t) {
				Ou(e, t);
			}
		while (1);
		return Xi = Yi = null, D.H = r, D.A = a, B = n, H === null ? (V = null, U = 0, ii(), G) : 0;
	}
	function Iu() {
		for (; H !== null && !Me();) Lu(H);
	}
	function Lu(e) {
		var t = Lc(e.alternate, e, Yl);
		e.memoizedProps = e.pendingProps, t === null ? Bu(e) : H = t;
	}
	function Ru(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = xc(n, t, t.pendingProps, t.type, void 0, U);
				break;
			case 11:
				t = xc(n, t, t.pendingProps, t.type.render, t.ref, U);
				break;
			case 5: No(t);
			default: Gc(n, t), t = H = hi(t, Yl), t = Lc(n, t, Yl);
		}
		e.memoizedProps = e.pendingProps, t === null ? Bu(e) : H = t;
	}
	function zu(e, t, n, r) {
		Xi = Yi = null, No(t), Fa = null, Ia = 0;
		var i = t.return;
		try {
			if (oc(e, i, t, n, U)) {
				G = 1, tc(e, Si(n, e.current)), H = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw H = i, t;
			G = 1, tc(e, Si(n, e.current)), H = null;
			return;
		}
		t.flags & 32768 ? (I || r === 1 ? e = !0 : ql || U & 536870912 ? e = !1 : (Kl = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = oo.current, r !== null && r.tag === 13 && (r.flags |= 16384))), Vu(t, e)) : Bu(t);
	}
	function Bu(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				Vu(t, Kl);
				return;
			}
			e = t.return;
			var n = Uc(t.alternate, t, Yl);
			if (n !== null) {
				H = n;
				return;
			}
			if (t = t.sibling, t !== null) {
				H = t;
				return;
			}
			H = t = e;
		} while (t !== null);
		G === 0 && (G = 5);
	}
	function Vu(e, t) {
		do {
			var n = Wc(e.alternate, e);
			if (n !== null) {
				n.flags &= 32767, H = n;
				return;
			}
			if (n = e.return, n !== null && (n.flags |= 32768, n.subtreeFlags = 0, n.deletions = null), !t && (e = e.sibling, e !== null)) {
				H = e;
				return;
			}
			H = e = n;
		} while (e !== null);
		G = 6, H = null;
	}
	function Hu(e, t, n, r, a, o, s, c, l) {
		e.cancelPendingCommit = null;
		do
			qu();
		while (lu !== 0);
		if (B & 6) throw Error(i(327));
		if (t !== null) {
			if (t === e.current) throw Error(i(177));
			if (o = t.lanes | t.childLanes, o |= ri, ot(e, n, o, s, c, l), e === V && (H = V = null, U = 0), du = t, uu = e, fu = n, pu = o, mu = a, hu = r, t.subtreeFlags & 10256 || t.flags & 10256 ? (e.callbackNode = null, e.callbackPriority = 0, td(Re, function() {
				return Ju(), null;
			})) : (e.callbackNode = null, e.callbackPriority = 0), r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
				r = D.T, D.T = null, a = O.p, O.p = 2, s = B, B |= 4;
				try {
					ul(e, t, n);
				} finally {
					B = s, O.p = a, D.T = r;
				}
			}
			lu = 1, Uu(), Wu(), Gu();
		}
	}
	function Uu() {
		if (lu === 1) {
			lu = 0;
			var e = uu, t = du, n = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || n) {
				n = D.T, D.T = null;
				var r = O.p;
				O.p = 2;
				var i = B;
				B |= 4;
				try {
					Cl(t, e);
					var a = Ud, o = jr(e.containerInfo), s = a.focusedElem, c = a.selectionRange;
					if (o !== s && s && s.ownerDocument && Ar(s.ownerDocument.documentElement, s)) {
						if (c !== null && Mr(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = kr(s, h), v = kr(s, g);
									if (_ && v && (p.rangeCount !== 1 || p.anchorNode !== _.node || p.anchorOffset !== _.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
										var y = d.createRange();
										y.setStart(_.node, _.offset), p.removeAllRanges(), h > g ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
									}
								}
							}
						}
						for (d = [], p = s; p = p.parentNode;) p.nodeType === 1 && d.push({
							element: p,
							left: p.scrollLeft,
							top: p.scrollTop
						});
						for (typeof s.focus == "function" && s.focus(), s = 0; s < d.length; s++) {
							var b = d[s];
							b.element.scrollLeft = b.left, b.element.scrollTop = b.top;
						}
					}
					cp = !!Hd, Ud = Hd = null;
				} finally {
					B = i, O.p = r, D.T = n;
				}
			}
			e.current = t, lu = 2;
		}
	}
	function Wu() {
		if (lu === 2) {
			lu = 0;
			var e = uu, t = du, n = !!(t.flags & 8772);
			if (t.subtreeFlags & 8772 || n) {
				n = D.T, D.T = null;
				var r = O.p;
				O.p = 2;
				var i = B;
				B |= 4;
				try {
					dl(e, t.alternate, t);
				} finally {
					B = i, O.p = r, D.T = n;
				}
			}
			lu = 3;
		}
	}
	function Gu() {
		if (lu === 4 || lu === 3) {
			lu = 0, Ne();
			var e = uu, t = du, n = fu, r = hu;
			t.subtreeFlags & 10256 || t.flags & 10256 ? lu = 5 : (lu = 0, du = uu = null, Ku(e, e.pendingLanes));
			var i = e.pendingLanes;
			if (i === 0 && (cu = null), dt(n), t = t.stateNode, We && typeof We.onCommitFiberRoot == "function") try {
				We.onCommitFiberRoot(Ue, t, void 0, (t.current.flags & 128) == 128);
			} catch {}
			if (r !== null) {
				t = D.T, i = O.p, O.p = 2, D.T = null;
				try {
					for (var a = e.onRecoverableError, o = 0; o < r.length; o++) {
						var s = r[o];
						a(s.value, { componentStack: s.stack });
					}
				} finally {
					D.T = t, O.p = i;
				}
			}
			fu & 3 && qu(), cd(e), i = e.pendingLanes, n & 261930 && i & 42 ? e === _u ? gu++ : (gu = 0, _u = e) : gu = 0, ld(0, !1);
		}
	}
	function Ku(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache, t != null && (e.pooledCache = null, fa(t)));
	}
	function qu() {
		return Uu(), Wu(), Gu(), Ju();
	}
	function Ju() {
		if (lu !== 5) return !1;
		var e = uu, t = pu;
		pu = 0;
		var n = dt(fu), r = D.T, a = O.p;
		try {
			O.p = 32 > n ? 32 : n, D.T = null, n = mu, mu = null;
			var o = uu, s = fu;
			if (lu = 0, du = uu = null, fu = 0, B & 6) throw Error(i(331));
			var c = B;
			if (B |= 4, Bl(o.current), Ml(o, o.current, s, n), B = c, ld(0, !1), We && typeof We.onPostCommitFiberRoot == "function") try {
				We.onPostCommitFiberRoot(Ue, o);
			} catch {}
			return !0;
		} finally {
			O.p = a, D.T = r, Ku(e, t);
		}
	}
	function Yu(e, t, n) {
		t = Si(n, t), t = rc(e.stateNode, t, 2), e = qa(e, t, 2), e !== null && (at(e, 2), cd(e));
	}
	function K(e, t, n) {
		if (e.tag === 3) Yu(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				Yu(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (cu === null || !cu.has(r))) {
					e = Si(n, e), n = ic(2), r = qa(t, n, 2), r !== null && (ac(n, r, t, e), at(r, 2), cd(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function Xu(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new Wl();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (Jl = !0, i.add(n), e = Zu.bind(null, e, t, n), t.then(e, e));
	}
	function Zu(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, V === e && (U & n) === n && (G === 4 || G === 3 && (U & 62914560) === U && 300 > Pe() - iu ? !(B & 2) && Du(e, 0) : Ql |= n, eu === U && (eu = 0)), cd(e);
	}
	function Qu(e, t) {
		t === 0 && (t = rt()), e = si(e, t), e !== null && (at(e, t), cd(e));
	}
	function $u(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), Qu(e, n);
	}
	function ed(e, t) {
		var n = 0;
		switch (e.tag) {
			case 31:
			case 13:
				var r = e.stateNode, a = e.memoizedState;
				a !== null && (n = a.retryLane);
				break;
			case 19:
				r = e.stateNode;
				break;
			case 22:
				r = e.stateNode._retryCache;
				break;
			default: throw Error(i(314));
		}
		r !== null && r.delete(t), Qu(e, n);
	}
	function td(e, t) {
		return Ae(e, t);
	}
	var nd = null, rd = null, id = !1, ad = !1, od = !1, sd = 0;
	function cd(e) {
		e !== rd && e.next === null && (rd === null ? nd = rd = e : rd = rd.next = e), ad = !0, id || (id = !0, q());
	}
	function ld(e, t) {
		if (!od && ad) {
			od = !0;
			do
				for (var n = !1, r = nd; r !== null;) {
					if (!t) {
						if (e !== 0) {
							var i = r.pendingLanes;
							if (i === 0) var a = 0;
							else {
								var o = r.suspendedLanes, s = r.pingedLanes;
								a = (1 << 31 - Ke(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 201326741 ? a & 201326741 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, md(r, a));
						} else a = U, a = et(r, r === V ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1), !(a & 3) || tt(r, a) || (n = !0, md(r, a));
					}
					r = r.next;
				}
			while (n);
			od = !1;
		}
	}
	function ud() {
		dd();
	}
	function dd() {
		ad = id = !1;
		var e = 0;
		sd !== 0 && Yd() && (e = sd);
		for (var t = Pe(), n = null, r = nd; r !== null;) {
			var i = r.next, a = fd(r, t);
			a === 0 ? (r.next = null, n === null ? nd = i : n.next = i, i === null && (rd = n)) : (n = r, (e !== 0 || a & 3) && (ad = !0)), r = i;
		}
		lu !== 0 && lu !== 5 || ld(e, !1), sd !== 0 && (sd = 0);
	}
	function fd(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - Ke(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = nt(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = V, n = U, n = et(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (W === 2 || W === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && je(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || tt(e, n)) {
			if (t = n & -n, t === e.callbackPriority) return t;
			switch (r !== null && je(r), dt(n)) {
				case 2:
				case 8:
					n = Le;
					break;
				case 32:
					n = Re;
					break;
				case 268435456:
					n = Be;
					break;
				default: n = Re;
			}
			return r = pd.bind(null, e), n = Ae(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && je(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function pd(e, t) {
		if (lu !== 0 && lu !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (qu() && e.callbackNode !== n) return null;
		var r = U;
		return r = et(e, e === V ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r === 0 ? null : (xu(e, r, t), fd(e, Pe()), e.callbackNode != null && e.callbackNode === n ? pd.bind(null, e) : null);
	}
	function md(e, t) {
		if (qu()) return null;
		xu(e, t, !0);
	}
	function q() {
		$d(function() {
			B & 6 ? Ae(Ie, ud) : dd();
		});
	}
	function hd() {
		if (sd === 0) {
			var e = ha;
			e === 0 && (e = Xe, Xe <<= 1, !(Xe & 261888) && (Xe = 256)), sd = e;
		}
		return sd;
	}
	function gd(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : on("" + e);
	}
	function _d(e, t) {
		var n = t.ownerDocument.createElement("input");
		return n.name = t.name, n.value = t.value, e.id && n.setAttribute("form", e.id), t.parentNode.insertBefore(n, t), e = new FormData(e), n.parentNode.removeChild(n), e;
	}
	function vd(e, t, n, r, i) {
		if (t === "submit" && n && n.stateNode === i) {
			var a = gd((i[gt] || null).action), o = r.submitter;
			o && (t = (t = o[gt] || null) ? gd(t.formAction) : o.getAttribute("formAction"), t !== null && (a = t, o = null));
			var s = new Dn("action", "action", null, r, i);
			e.push({
				event: s,
				listeners: [{
					instance: null,
					listener: function() {
						if (r.defaultPrevented) {
							if (sd !== 0) {
								var e = o ? _d(i, o) : new FormData(i);
								ks(n, {
									pending: !0,
									data: e,
									method: i.method,
									action: a
								}, null, e);
							}
						} else typeof a == "function" && (s.preventDefault(), e = o ? _d(i, o) : new FormData(i), ks(n, {
							pending: !0,
							data: e,
							method: i.method,
							action: a
						}, a, e));
					},
					currentTarget: i
				}]
			});
		}
	}
	for (var yd = 0; yd < Qr.length; yd++) {
		var bd = Qr[yd];
		$r(bd.toLowerCase(), "on" + (bd[0].toUpperCase() + bd.slice(1)));
	}
	$r(Wr, "onAnimationEnd"), $r(Gr, "onAnimationIteration"), $r(Kr, "onAnimationStart"), $r("dblclick", "onDoubleClick"), $r("focusin", "onFocus"), $r("focusout", "onBlur"), $r(qr, "onTransitionRun"), $r(Jr, "onTransitionStart"), $r(Yr, "onTransitionCancel"), $r(Xr, "onTransitionEnd"), A("onMouseEnter", ["mouseout", "mouseover"]), A("onMouseLeave", ["mouseout", "mouseover"]), A("onPointerEnter", ["pointerout", "pointerover"]), A("onPointerLeave", ["pointerout", "pointerover"]), jt("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), jt("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), jt("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), jt("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), jt("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), jt("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var xd = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), Sd = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(xd));
	function Cd(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			a: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break a;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						ei(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break a;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						ei(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function J(e, t) {
		var n = t[vt];
		n === void 0 && (n = t[vt] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (Dd(t, e, 2, !1), n.add(r));
	}
	function wd(e, t, n) {
		var r = 0;
		t && (r |= 4), Dd(n, e, r, t);
	}
	var Td = "_reactListening" + Math.random().toString(36).slice(2);
	function Ed(e) {
		if (!e[Td]) {
			e[Td] = !0, kt.forEach(function(t) {
				t !== "selectionchange" && (Sd.has(t) || wd(t, !1, e), wd(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[Td] || (t[Td] = !0, wd("selectionchange", !1, t));
		}
	}
	function Dd(e, t, n, r) {
		switch (hp(t)) {
			case 2:
				var i = lp;
				break;
			case 8:
				i = up;
				break;
			default: i = dp;
		}
		n = i.bind(null, t, n, e), i = void 0, !gn || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function Od(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) a: for (;;) {
			if (r === null) return;
			var s = r.tag;
			if (s === 3 || s === 4) {
				var c = r.stateNode.containerInfo;
				if (c === i) break;
				if (s === 4) for (s = r.return; s !== null;) {
					var l = s.tag;
					if ((l === 3 || l === 4) && s.stateNode.containerInfo === i) return;
					s = s.return;
				}
				for (; c !== null;) {
					if (s = wt(c), s === null) return;
					if (l = s.tag, l === 5 || l === 6 || l === 26 || l === 27) {
						r = a = s;
						continue a;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		pn(function() {
			var r = a, i = cn(n), s = [];
			a: {
				var c = Zr.get(e);
				if (c !== void 0) {
					var l = Dn, u = e;
					switch (e) {
						case "keypress": if (Sn(n) === 0) break a;
						case "keydown":
						case "keyup":
							l = Wn;
							break;
						case "focusin":
							u = "focus", l = Fn;
							break;
						case "focusout":
							u = "blur", l = Fn;
							break;
						case "beforeblur":
						case "afterblur":
							l = Fn;
							break;
						case "click": if (n.button === 2) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							l = Nn;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = Pn;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = Kn;
							break;
						case Wr:
						case Gr:
						case Kr:
							l = In;
							break;
						case Xr:
							l = qn;
							break;
						case "scroll":
						case "scrollend":
							l = N;
							break;
						case "wheel":
							l = Jn;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Ln;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = Gn;
							break;
						case "toggle":
						case "beforetoggle": l = P;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, g = g.tag, g !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = mn(m, p), g != null && d.push(kd(m, g, h))), f) break;
						m = m.return;
					}
					0 < d.length && (c = new l(c, u, null, n, i), s.push({
						event: c,
						listeners: d
					}));
				}
			}
			if (!(t & 7)) {
				a: {
					if (c = e === "mouseover" || e === "pointerover", l = e === "mouseout" || e === "pointerout", c && n !== sn && (u = n.relatedTarget || n.fromElement) && (wt(u) || u[_t])) break a;
					if ((l || c) && (c = i.window === i ? i : (c = i.ownerDocument) ? c.defaultView || c.parentWindow : window, l ? (u = n.relatedTarget || n.toElement, l = r, u = u ? wt(u) : null, u !== null && (f = o(u), d = u.tag, u !== f || d !== 5 && d !== 27 && d !== 6) && (u = null)) : (l = null, u = r), l !== u)) {
						if (d = Nn, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = Gn, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = l == null ? c : Et(l), h = u == null ? c : Et(u), c = new d(g, m + "leave", l, n, i), c.target = f, c.relatedTarget = h, g = null, wt(i) === r && (d = new d(p, m + "enter", u, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, l && u) b: {
							for (d = jd, p = l, m = u, h = 0, g = p; g; g = d(g)) h++;
							g = 0;
							for (var _ = m; _; _ = d(_)) g++;
							for (; 0 < h - g;) p = d(p), h--;
							for (; 0 < g - h;) m = d(m), g--;
							for (; h--;) {
								if (p === m || m !== null && p === m.alternate) {
									d = p;
									break b;
								}
								p = d(p), m = d(m);
							}
							d = null;
						}
						else d = null;
						l !== null && Md(s, c, l, d, !1), u !== null && f !== null && Md(s, f, u, d, !0);
					}
				}
				a: {
					if (c = r ? Et(r) : window, l = c.nodeName && c.nodeName.toLowerCase(), l === "select" || l === "input" && c.type === "file") var v = mr;
					else if (cr(c)) {
						if (hr) v = wr;
						else {
							v = Sr;
							var y = xr;
						}
					} else l = c.nodeName, !l || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && nn(r.elementType) && (v = mr) : v = Cr;
					if (v &&= v(e, r)) {
						lr(s, v, n, i);
						break a;
					}
					y && y(e, c, r), e === "focusout" && r && c.type === "number" && r.memoizedProps.value != null && Yt(c, "number", c.value);
				}
				switch (y = r ? Et(r) : window, e) {
					case "focusin":
						(cr(y) || y.contentEditable === "true") && (Pr = y, Fr = r, Ir = null);
						break;
					case "focusout":
						Ir = Fr = Pr = null;
						break;
					case "mousedown":
						Lr = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						Lr = !1, Rr(s, n, i);
						break;
					case "selectionchange": if (Nr) break;
					case "keydown":
					case "keyup": Rr(s, n, i);
				}
				var b;
				if (Xn) b: {
					switch (e) {
						case "compositionstart":
							var x = "onCompositionStart";
							break b;
						case "compositionend":
							x = "onCompositionEnd";
							break b;
						case "compositionupdate":
							x = "onCompositionUpdate";
							break b;
					}
					x = void 0;
				}
				else ir ? nr(e, n) && (x = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (x = "onCompositionStart");
				x && ($n && n.locale !== "ko" && (ir || x !== "onCompositionStart" ? x === "onCompositionEnd" && ir && (b = xn()) : (vn = i, yn = "value" in vn ? vn.value : vn.textContent, ir = !0)), y = Ad(r, x), 0 < y.length && (x = new Rn(x, e, null, n, i), s.push({
					event: x,
					listeners: y
				}), b ? x.data = b : (b = rr(n), b !== null && (x.data = b)))), (b = Qn ? ar(e, n) : or(e, n)) && (x = Ad(r, "onBeforeInput"), 0 < x.length && (y = new Rn("onBeforeInput", "beforeinput", null, n, i), s.push({
					event: y,
					listeners: x
				}), y.data = b)), vd(s, e, r, n, i);
			}
			Cd(s, t);
		});
	}
	function kd(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function Ad(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			if (i = i.tag, i !== 5 && i !== 26 && i !== 27 || a === null || (i = mn(e, n), i != null && r.unshift(kd(e, i, a)), i = mn(e, t), i != null && r.push(kd(e, i, a))), e.tag === 3) return r;
			e = e.return;
		}
		return [];
	}
	function jd(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5 && e.tag !== 27);
		return e || null;
	}
	function Md(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (s = s.tag, c !== null && c === r) break;
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = mn(n, a), l != null && o.unshift(kd(n, l, c))) : i || (l = mn(n, a), l != null && o.push(kd(n, l, c)))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var Nd = /\r\n?/g, Pd = /\u0000|\uFFFD/g;
	function Fd(e) {
		return (typeof e == "string" ? e : "" + e).replace(Nd, "\n").replace(Pd, "");
	}
	function Id(e, t) {
		return t = Fd(t), Fd(e) === t;
	}
	function Y(e, t, n, r, a, o) {
		switch (n) {
			case "children":
				typeof r == "string" ? t === "body" || t === "textarea" && r === "" || $t(e, r) : (typeof r == "number" || typeof r == "bigint") && t !== "body" && $t(e, "" + r);
				break;
			case "className":
				Lt(e, "class", r);
				break;
			case "tabIndex":
				Lt(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				Lt(e, n, r);
				break;
			case "style":
				j(e, r, o);
				break;
			case "data": if (t !== "object") {
				Lt(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = on("" + r), e.setAttribute(n, r);
				break;
			case "action":
			case "formAction":
				if (typeof r == "function") {
					e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				}
				if (typeof o == "function" && (n === "formAction" ? (t !== "input" && Y(e, t, "name", a.name, a, null), Y(e, t, "formEncType", a.formEncType, a, null), Y(e, t, "formMethod", a.formMethod, a, null), Y(e, t, "formTarget", a.formTarget, a, null)) : (Y(e, t, "encType", a.encType, a, null), Y(e, t, "method", a.method, a, null), Y(e, t, "target", a.target, a, null))), r == null || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = on("" + r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = M);
				break;
			case "onScroll":
				r != null && J("scroll", e);
				break;
			case "onScrollEnd":
				r != null && J("scrollend", e);
				break;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						e.innerHTML = n;
					}
				}
				break;
			case "multiple":
				e.multiple = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "muted":
				e.muted = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (r == null || typeof r == "function" || typeof r == "boolean" || typeof r == "symbol") {
					e.removeAttribute("xlink:href");
					break;
				}
				n = on("" + r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "" + r) : e.removeAttribute(n);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				r && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
				break;
			case "capture":
			case "download":
				!0 === r ? e.setAttribute(n, "") : !1 !== r && r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				r != null && typeof r != "function" && typeof r != "symbol" && !isNaN(r) && 1 <= r ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "rowSpan":
			case "start":
				r == null || typeof r == "function" || typeof r == "symbol" || isNaN(r) ? e.removeAttribute(n) : e.setAttribute(n, r);
				break;
			case "popover":
				J("beforetoggle", e), J("toggle", e), It(e, "popover", r);
				break;
			case "xlinkActuate":
				Rt(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				Rt(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				Rt(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				Rt(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				Rt(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				Rt(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				Rt(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				Rt(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				Rt(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				It(e, "is", r);
				break;
			case "innerText":
			case "textContent": break;
			default: (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") && (n = rn.get(n) || n, It(e, n, r));
		}
	}
	function Ld(e, t, n, r, a, o) {
		switch (n) {
			case "style":
				j(e, r, o);
				break;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						e.innerHTML = n;
					}
				}
				break;
			case "children":
				typeof r == "string" ? $t(e, r) : (typeof r == "number" || typeof r == "bigint") && $t(e, "" + r);
				break;
			case "onScroll":
				r != null && J("scroll", e);
				break;
			case "onScrollEnd":
				r != null && J("scrollend", e);
				break;
			case "onClick":
				r != null && (e.onclick = M);
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": break;
			case "innerText":
			case "textContent": break;
			default: if (!At.hasOwnProperty(n)) a: {
				if (n[0] === "o" && n[1] === "n" && (a = n.endsWith("Capture"), t = n.slice(2, a ? n.length - 7 : void 0), o = e[gt] || null, o = o == null ? null : o[n], typeof o == "function" && e.removeEventListener(t, o, a), typeof r == "function")) {
					typeof o != "function" && o !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(t, r, a);
					break a;
				}
				n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : It(e, n, r);
			}
		}
	}
	function Rd(e, t, n) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				J("error", e), J("load", e);
				var r = !1, a = !1, o;
				for (o in n) if (n.hasOwnProperty(o)) {
					var s = n[o];
					if (s != null) switch (o) {
						case "src":
							r = !0;
							break;
						case "srcSet":
							a = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(i(137, t));
						default: Y(e, t, o, s, n, null);
					}
				}
				a && Y(e, t, "srcSet", n.srcSet, n, null), r && Y(e, t, "src", n.src, n, null);
				return;
			case "input":
				J("invalid", e);
				var c = o = s = a = null, l = null, u = null;
				for (r in n) if (n.hasOwnProperty(r)) {
					var d = n[r];
					if (d != null) switch (r) {
						case "name":
							a = d;
							break;
						case "type":
							s = d;
							break;
						case "checked":
							l = d;
							break;
						case "defaultChecked":
							u = d;
							break;
						case "value":
							o = d;
							break;
						case "defaultValue":
							c = d;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (d != null) throw Error(i(137, t));
							break;
						default: Y(e, t, r, d, n, null);
					}
				}
				Jt(e, o, c, l, u, s, a, !1);
				return;
			case "select":
				for (a in J("invalid", e), r = s = o = null, n) if (n.hasOwnProperty(a) && (c = n[a], c != null)) switch (a) {
					case "value":
						o = c;
						break;
					case "defaultValue":
						s = c;
						break;
					case "multiple": r = c;
					default: Y(e, t, a, c, n, null);
				}
				t = o, n = s, e.multiple = !!r, t == null ? n != null && Xt(e, !!r, n, !0) : Xt(e, !!r, t, !1);
				return;
			case "textarea":
				for (s in J("invalid", e), o = a = r = null, n) if (n.hasOwnProperty(s) && (c = n[s], c != null)) switch (s) {
					case "value":
						r = c;
						break;
					case "defaultValue":
						a = c;
						break;
					case "children":
						o = c;
						break;
					case "dangerouslySetInnerHTML":
						if (c != null) throw Error(i(91));
						break;
					default: Y(e, t, s, c, n, null);
				}
				Qt(e, r, a, o);
				return;
			case "option":
				for (l in n) if (n.hasOwnProperty(l) && (r = n[l], r != null)) switch (l) {
					case "selected":
						e.selected = r && typeof r != "function" && typeof r != "symbol";
						break;
					default: Y(e, t, l, r, n, null);
				}
				return;
			case "dialog":
				J("beforetoggle", e), J("toggle", e), J("cancel", e), J("close", e);
				break;
			case "iframe":
			case "object":
				J("load", e);
				break;
			case "video":
			case "audio":
				for (r = 0; r < xd.length; r++) J(xd[r], e);
				break;
			case "image":
				J("error", e), J("load", e);
				break;
			case "details":
				J("toggle", e);
				break;
			case "embed":
			case "source":
			case "link": J("error", e), J("load", e);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (u in n) if (n.hasOwnProperty(u) && (r = n[u], r != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(i(137, t));
					default: Y(e, t, u, r, n, null);
				}
				return;
			default: if (nn(t)) {
				for (d in n) n.hasOwnProperty(d) && (r = n[d], r !== void 0 && Ld(e, t, d, r, n, void 0));
				return;
			}
		}
		for (c in n) n.hasOwnProperty(c) && (r = n[c], r != null && Y(e, t, c, r, n, null));
	}
	function zd(e, t, n, r) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var a = null, o = null, s = null, c = null, l = null, u = null, d = null;
				for (m in n) {
					var f = n[m];
					if (n.hasOwnProperty(m) && f != null) switch (m) {
						case "checked": break;
						case "value": break;
						case "defaultValue": l = f;
						default: r.hasOwnProperty(m) || Y(e, t, m, null, r, f);
					}
				}
				for (var p in r) {
					var m = r[p];
					if (f = n[p], r.hasOwnProperty(p) && (m != null || f != null)) switch (p) {
						case "type":
							o = m;
							break;
						case "name":
							a = m;
							break;
						case "checked":
							u = m;
							break;
						case "defaultChecked":
							d = m;
							break;
						case "value":
							s = m;
							break;
						case "defaultValue":
							c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(i(137, t));
							break;
						default: m !== f && Y(e, t, p, m, r, f);
					}
				}
				qt(e, s, c, l, u, d, o, a);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || Y(e, t, o, null, r, l);
				}
				for (a in r) if (o = r[a], l = n[a], r.hasOwnProperty(a) && (o != null || l != null)) switch (a) {
					case "value":
						p = o;
						break;
					case "defaultValue":
						c = o;
						break;
					case "multiple": s = o;
					default: o !== l && Y(e, t, a, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? Xt(e, !!n, n ? [] : "", !1) : Xt(e, !!n, t, !0)) : Xt(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (a = n[c], n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c)) switch (c) {
					case "value": break;
					case "children": break;
					default: Y(e, t, c, null, r, a);
				}
				for (s in r) if (a = r[s], o = n[s], r.hasOwnProperty(s) && (a != null || o != null)) switch (s) {
					case "value":
						p = a;
						break;
					case "defaultValue":
						m = a;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (a != null) throw Error(i(91));
						break;
					default: a !== o && Y(e, t, s, a, r, o);
				}
				Zt(e, p, m);
				return;
			case "option":
				for (var h in n) if (p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h)) switch (h) {
					case "selected":
						e.selected = !1;
						break;
					default: Y(e, t, h, null, r, p);
				}
				for (l in r) if (p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null)) switch (l) {
					case "selected":
						e.selected = p && typeof p != "function" && typeof p != "symbol";
						break;
					default: Y(e, t, l, p, r, m);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var g in n) p = n[g], n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && Y(e, t, g, null, r, p);
				for (u in r) if (p = r[u], m = n[u], r.hasOwnProperty(u) && p !== m && (p != null || m != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (p != null) throw Error(i(137, t));
						break;
					default: Y(e, t, u, p, r, m);
				}
				return;
			default: if (nn(t)) {
				for (var _ in n) p = n[_], n.hasOwnProperty(_) && p !== void 0 && !r.hasOwnProperty(_) && Ld(e, t, _, void 0, r, p);
				for (d in r) p = r[d], m = n[d], !r.hasOwnProperty(d) || p === m || p === void 0 && m === void 0 || Ld(e, t, d, p, r, m);
				return;
			}
		}
		for (var v in n) p = n[v], n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && Y(e, t, v, null, r, p);
		for (f in r) p = r[f], m = n[f], !r.hasOwnProperty(f) || p === m || p == null && m == null || Y(e, t, f, p, r, m);
	}
	function Bd(e) {
		switch (e) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function Vd() {
		if (typeof performance.getEntriesByType == "function") {
			for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), r = 0; r < n.length; r++) {
				var i = n[r], a = i.transferSize, o = i.initiatorType, s = i.duration;
				if (a && s && Bd(o)) {
					for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
						var c = n[r], l = c.startTime;
						if (l > s) break;
						var u = c.transferSize, d = c.initiatorType;
						u && Bd(d) && (c = c.responseEnd, o += u * (c < s ? 1 : (s - l) / (c - l)));
					}
					if (--r, t += 8 * (a + o) / (i.duration / 1e3), e++, 10 < e) break;
				}
			}
			if (0 < e) return t / e / 1e6;
		}
		return navigator.connection && (e = navigator.connection.downlink, typeof e == "number") ? e : 5;
	}
	var Hd = null, Ud = null;
	function Wd(e) {
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	function Gd(e) {
		switch (e) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function Kd(e, t) {
		if (e === 0) switch (t) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return e === 1 && t === "foreignObject" ? 0 : e;
	}
	function qd(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var Jd = null;
	function Yd() {
		var e = window.event;
		return e && e.type === "popstate" ? e !== Jd && (Jd = e, !0) : (Jd = null, !1);
	}
	var Xd = typeof setTimeout == "function" ? setTimeout : void 0, Zd = typeof clearTimeout == "function" ? clearTimeout : void 0, Qd = typeof Promise == "function" ? Promise : void 0, $d = typeof queueMicrotask == "function" ? queueMicrotask : Qd === void 0 ? Xd : function(e) {
		return Qd.resolve(null).then(e).catch(ef);
	};
	function ef(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function tf(e) {
		return e === "head";
	}
	function nf(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if (n = i.data, n === "/$" || n === "/&") {
					if (r === 0) {
						e.removeChild(i), Np(t);
						return;
					}
					r--;
				} else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&") r++;
				else if (n === "html") _f(e.ownerDocument.documentElement);
				else if (n === "head") {
					n = e.ownerDocument.head, _f(n);
					for (var a = n.firstChild; a;) {
						var o = a.nextSibling, s = a.nodeName;
						a[St] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
					}
				} else n === "body" && _f(e.ownerDocument.body);
			}
			n = i;
		} while (n);
		Np(t);
	}
	function rf(e, t) {
		var n = e;
		e = 0;
		do {
			var r = n.nextSibling;
			if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display, n.style.display = "none") : (n.style.display = n._stashedDisplay || "", n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue, n.nodeValue = "") : n.nodeValue = n._stashedText || ""), r && r.nodeType === 8) {
				if (n = r.data, n === "/$") {
					if (e === 0) break;
					e--;
				} else n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
			}
			n = r;
		} while (n);
	}
	function af(e) {
		var t = e.firstChild;
		for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
			var n = t;
			switch (t = t.nextSibling, n.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					af(n), Ct(n);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if (n.rel.toLowerCase() === "stylesheet") continue;
			}
			e.removeChild(n);
		}
	}
	function of(e, t, n, r) {
		for (; e.nodeType === 1;) {
			var i = n;
			if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
				if (!r && (e.nodeName !== "INPUT" || e.type !== "hidden")) break;
			} else if (!r) {
				if (t === "input" && e.type === "hidden") {
					var a = i.name == null ? null : "" + i.name;
					if (i.type === "hidden" && e.getAttribute("name") === a) return e;
				} else return e;
			} else if (!e[St]) switch (t) {
				case "meta":
					if (!e.hasAttribute("itemprop")) break;
					return e;
				case "link":
					if (a = e.getAttribute("rel"), a === "stylesheet" && e.hasAttribute("data-precedence") || a !== i.rel || e.getAttribute("href") !== (i.href == null || i.href === "" ? null : i.href) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin) || e.getAttribute("title") !== (i.title == null ? null : i.title)) break;
					return e;
				case "style":
					if (e.hasAttribute("data-precedence")) break;
					return e;
				case "script":
					if (a = e.getAttribute("src"), (a !== (i.src == null ? null : i.src) || e.getAttribute("type") !== (i.type == null ? null : i.type) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin)) && a && e.hasAttribute("async") && !e.hasAttribute("itemprop")) break;
					return e;
				default: return e;
			}
			if (e = ff(e.nextSibling), e === null) break;
		}
		return null;
	}
	function sf(e, t, n) {
		if (t === "") return null;
		for (; e.nodeType !== 3;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = ff(e.nextSibling), e === null)) return null;
		return e;
	}
	function cf(e, t) {
		for (; e.nodeType !== 8;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = ff(e.nextSibling), e === null)) return null;
		return e;
	}
	function lf(e) {
		return e.data === "$?" || e.data === "$~";
	}
	function uf(e) {
		return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading";
	}
	function df(e, t) {
		var n = e.ownerDocument;
		if (e.data === "$~") e._reactRetry = t;
		else if (e.data !== "$?" || n.readyState !== "loading") t();
		else {
			var r = function() {
				t(), n.removeEventListener("DOMContentLoaded", r);
			};
			n.addEventListener("DOMContentLoaded", r), e._reactRetry = r;
		}
	}
	function ff(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if (t = e.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
				if (t === "/$" || t === "/&") return null;
			}
		}
		return e;
	}
	var pf = null;
	function mf(e) {
		e = e.nextSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "/$" || n === "/&") {
					if (t === 0) return ff(e.nextSibling);
					t--;
				} else n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++;
			}
			e = e.nextSibling;
		}
		return null;
	}
	function hf(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
					if (t === 0) return e;
					t--;
				} else n !== "/$" && n !== "/&" || t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	function gf(e, t, n) {
		switch (t = Wd(n), e) {
			case "html":
				if (e = t.documentElement, !e) throw Error(i(452));
				return e;
			case "head":
				if (e = t.head, !e) throw Error(i(453));
				return e;
			case "body":
				if (e = t.body, !e) throw Error(i(454));
				return e;
			default: throw Error(i(451));
		}
	}
	function _f(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		Ct(e);
	}
	var vf = /* @__PURE__ */ new Map(), yf = /* @__PURE__ */ new Set();
	function bf(e) {
		return typeof e.getRootNode == "function" ? e.getRootNode() : e.nodeType === 9 ? e : e.ownerDocument;
	}
	var xf = O.d;
	O.d = {
		f: Sf,
		r: Cf,
		D: Ef,
		C: Df,
		L: Of,
		m: kf,
		X: jf,
		S: Af,
		M: Mf
	};
	function Sf() {
		var e = xf.f(), t = Tu();
		return e || t;
	}
	function Cf(e) {
		var t = Tt(e);
		t !== null && t.tag === 5 && t.type === "form" ? js(t) : xf.r(e);
	}
	var wf = typeof document > "u" ? null : document;
	function Tf(e, t, n) {
		var r = wf;
		if (r && typeof t == "string" && t) {
			var i = Kt(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), yf.has(i) || (yf.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), Rd(t, "link", e), Ot(t), r.head.appendChild(t)));
		}
	}
	function Ef(e) {
		xf.D(e), Tf("dns-prefetch", e, null);
	}
	function Df(e, t) {
		xf.C(e, t), Tf("preconnect", e, t);
	}
	function Of(e, t, n) {
		xf.L(e, t, n);
		var r = wf;
		if (r && e && t) {
			var i = "link[rel=\"preload\"][as=\"" + Kt(t) + "\"]";
			t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + Kt(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + Kt(n.imageSizes) + "\"]")) : i += "[href=\"" + Kt(e) + "\"]";
			var a = i;
			switch (t) {
				case "style":
					a = Pf(e);
					break;
				case "script": a = Rf(e);
			}
			vf.has(a) || (e = h({
				rel: "preload",
				href: t === "image" && n && n.imageSrcSet ? void 0 : e,
				as: t
			}, n), vf.set(a, e), r.querySelector(i) !== null || t === "style" && r.querySelector(Ff(a)) || t === "script" && r.querySelector(zf(a)) || (t = r.createElement("link"), Rd(t, "link", e), Ot(t), r.head.appendChild(t)));
		}
	}
	function kf(e, t) {
		xf.m(e, t);
		var n = wf;
		if (n && e) {
			var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + Kt(r) + "\"][href=\"" + Kt(e) + "\"]", a = i;
			switch (r) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": a = Rf(e);
			}
			if (!vf.has(a) && (e = h({
				rel: "modulepreload",
				href: e
			}, t), vf.set(a, e), n.querySelector(i) === null)) {
				switch (r) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (n.querySelector(zf(a))) return;
				}
				r = n.createElement("link"), Rd(r, "link", e), Ot(r), n.head.appendChild(r);
			}
		}
	}
	function Af(e, t, n) {
		xf.S(e, t, n);
		var r = wf;
		if (r && e) {
			var i = Dt(r).hoistableStyles, a = Pf(e);
			t ||= "default";
			var o = i.get(a);
			if (!o) {
				var s = {
					loading: 0,
					preload: null
				};
				if (o = r.querySelector(Ff(a))) s.loading = 5;
				else {
					e = h({
						rel: "stylesheet",
						href: e,
						"data-precedence": t
					}, n), (n = vf.get(a)) && Hf(e, n);
					var c = o = r.createElement("link");
					Ot(c), Rd(c, "link", e), c._p = new Promise(function(e, t) {
						c.onload = e, c.onerror = t;
					}), c.addEventListener("load", function() {
						s.loading |= 1;
					}), c.addEventListener("error", function() {
						s.loading |= 2;
					}), s.loading |= 4, Vf(o, t, r);
				}
				o = {
					type: "stylesheet",
					instance: o,
					count: 1,
					state: s
				}, i.set(a, o);
			}
		}
	}
	function jf(e, t) {
		xf.X(e, t);
		var n = wf;
		if (n && e) {
			var r = Dt(n).hoistableScripts, i = Rf(e), a = r.get(i);
			a || (a = n.querySelector(zf(i)), a || (e = h({
				src: e,
				async: !0
			}, t), (t = vf.get(i)) && Uf(e, t), a = n.createElement("script"), Ot(a), Rd(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Mf(e, t) {
		xf.M(e, t);
		var n = wf;
		if (n && e) {
			var r = Dt(n).hoistableScripts, i = Rf(e), a = r.get(i);
			a || (a = n.querySelector(zf(i)), a || (e = h({
				src: e,
				async: !0,
				type: "module"
			}, t), (t = vf.get(i)) && Uf(e, t), a = n.createElement("script"), Ot(a), Rd(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Nf(e, t, n, r) {
		var a = (a = ge.current) ? bf(a) : null;
		if (!a) throw Error(i(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (t = Pf(n.href), n = Dt(a).hoistableStyles, r = n.get(t), r || (r = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, n.set(t, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
					e = Pf(n.href);
					var o = Dt(a).hoistableStyles, s = o.get(e);
					if (s || (a = a.ownerDocument || a, s = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, o.set(e, s), (o = a.querySelector(Ff(e))) && !o._p && (s.instance = o, s.state.loading = 5), vf.has(e) || (n = {
						rel: "preload",
						as: "style",
						href: n.href,
						crossOrigin: n.crossOrigin,
						integrity: n.integrity,
						media: n.media,
						hrefLang: n.hrefLang,
						referrerPolicy: n.referrerPolicy
					}, vf.set(e, n), o || Lf(a, e, n, s.state))), t && r === null) throw Error(i(528, ""));
					return s;
				}
				if (t && r !== null) throw Error(i(529, ""));
				return null;
			case "script": return t = n.async, n = n.src, typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (t = Rf(n), n = Dt(a).hoistableScripts, r = n.get(t), r || (r = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, n.set(t, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(i(444, e));
		}
	}
	function Pf(e) {
		return "href=\"" + Kt(e) + "\"";
	}
	function Ff(e) {
		return "link[rel=\"stylesheet\"][" + e + "]";
	}
	function If(e) {
		return h({}, e, {
			"data-precedence": e.precedence,
			precedence: null
		});
	}
	function Lf(e, t, n, r) {
		e.querySelector("link[rel=\"preload\"][as=\"style\"][" + t + "]") ? r.loading = 1 : (t = e.createElement("link"), r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		}), Rd(t, "link", n), Ot(t), e.head.appendChild(t));
	}
	function Rf(e) {
		return "[src=\"" + Kt(e) + "\"]";
	}
	function zf(e) {
		return "script[async]" + e;
	}
	function Bf(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + Kt(n.href) + "\"]");
				if (r) return t.instance = r, Ot(r), r;
				var a = h({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), Ot(r), Rd(r, "style", a), Vf(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				a = Pf(n.href);
				var o = e.querySelector(Ff(a));
				if (o) return t.state.loading |= 4, t.instance = o, Ot(o), o;
				r = If(n), (a = vf.get(a)) && Hf(r, a), o = (e.ownerDocument || e).createElement("link"), Ot(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), Rd(o, "link", r), t.state.loading |= 4, Vf(o, n.precedence, e), t.instance = o;
			case "script": return o = Rf(n.src), (a = e.querySelector(zf(o))) ? (t.instance = a, Ot(a), a) : (r = n, (a = vf.get(o)) && (r = h({}, n), Uf(r, a)), e = e.ownerDocument || e, a = e.createElement("script"), Ot(a), Rd(a, "link", r), e.head.appendChild(a), t.instance = a);
			case "void": return null;
			default: throw Error(i(443, t.type));
		}
		else t.type === "stylesheet" && !(t.state.loading & 4) && (r = t.instance, t.state.loading |= 4, Vf(r, n.precedence, e));
		return t.instance;
	}
	function Vf(e, t, n) {
		for (var r = n.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), i = r.length ? r[r.length - 1] : null, a = i, o = 0; o < r.length; o++) {
			var s = r[o];
			if (s.dataset.precedence === t) a = s;
			else if (a !== i) break;
		}
		a ? a.parentNode.insertBefore(e, a.nextSibling) : (t = n.nodeType === 9 ? n.head : n, t.insertBefore(e, t.firstChild));
	}
	function Hf(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.title ??= t.title;
	}
	function Uf(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.integrity ??= t.integrity;
	}
	var X = null;
	function Wf(e, t, n) {
		if (X === null) {
			var r = /* @__PURE__ */ new Map(), i = X = /* @__PURE__ */ new Map();
			i.set(n, r);
		} else i = X, r = i.get(n), r || (r = /* @__PURE__ */ new Map(), i.set(n, r));
		if (r.has(e)) return r;
		for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
			var a = n[i];
			if (!(a[St] || a[ht] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
				var o = a.getAttribute(t) || "";
				o = e + o;
				var s = r.get(o);
				s ? s.push(a) : r.set(o, [a]);
			}
		}
		return r;
	}
	function Gf(e, t, n) {
		e = e.ownerDocument || e, e.head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null);
	}
	function Z(e, t, n) {
		if (n === 1 || t.itemProp != null) return !1;
		switch (e) {
			case "meta":
			case "title": return !0;
			case "style":
				if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
				return !0;
			case "link":
				if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
				switch (t.rel) {
					case "stylesheet": return e = t.disabled, typeof t.precedence == "string" && e == null;
					default: return !0;
				}
			case "script": if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
		}
		return !1;
	}
	function Q(e) {
		return !(e.type === "stylesheet" && !(e.state.loading & 3));
	}
	function Kf(e, t, n, r) {
		if (n.type === "stylesheet" && (typeof r.media != "string" || !1 !== matchMedia(r.media).matches) && !(n.state.loading & 4)) {
			if (n.instance === null) {
				var i = Pf(r.href), a = t.querySelector(Ff(i));
				if (a) {
					t = a._p, typeof t == "object" && t && typeof t.then == "function" && (e.count++, e = Yf.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, Ot(a);
					return;
				}
				a = t.ownerDocument || t, r = If(r), (i = vf.get(i)) && Hf(r, i), a = a.createElement("link"), Ot(a);
				var o = a;
				o._p = new Promise(function(e, t) {
					o.onload = e, o.onerror = t;
				}), Rd(a, "link", r), n.instance = a;
			}
			e.stylesheets === null && (e.stylesheets = /* @__PURE__ */ new Map()), e.stylesheets.set(n, t), (t = n.state.preload) && !(n.state.loading & 3) && (e.count++, n = Yf.bind(e), t.addEventListener("load", n), t.addEventListener("error", n));
		}
	}
	var qf = 0;
	function Jf(e, t) {
		return e.stylesheets && e.count === 0 && Zf(e, e.stylesheets), 0 < e.count || 0 < e.imgCount ? function(n) {
			var r = setTimeout(function() {
				if (e.stylesheets && Zf(e, e.stylesheets), e.unsuspend) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, 6e4 + t);
			0 < e.imgBytes && qf === 0 && (qf = 62500 * Vd());
			var i = setTimeout(function() {
				if (e.waitingForImages = !1, e.count === 0 && (e.stylesheets && Zf(e, e.stylesheets), e.unsuspend)) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, (e.imgBytes > qf ? 50 : 800) + t);
			return e.unsuspend = n, function() {
				e.unsuspend = null, clearTimeout(r), clearTimeout(i);
			};
		} : null;
	}
	function Yf() {
		if (this.count--, this.count === 0 && (this.imgCount === 0 || !this.waitingForImages)) {
			if (this.stylesheets) Zf(this, this.stylesheets);
			else if (this.unsuspend) {
				var e = this.unsuspend;
				this.unsuspend = null, e();
			}
		}
	}
	var Xf = null;
	function Zf(e, t) {
		e.stylesheets = null, e.unsuspend !== null && (e.count++, Xf = /* @__PURE__ */ new Map(), t.forEach(Qf, e), Xf = null, Yf.call(e));
	}
	function Qf(e, t) {
		if (!(t.state.loading & 4)) {
			var n = Xf.get(e);
			if (n) var r = n.get(null);
			else {
				n = /* @__PURE__ */ new Map(), Xf.set(e, n);
				for (var i = e.querySelectorAll("link[data-precedence],style[data-precedence]"), a = 0; a < i.length; a++) {
					var o = i[a];
					(o.nodeName === "LINK" || o.getAttribute("media") !== "not all") && (n.set(o.dataset.precedence, o), r = o);
				}
				r && n.set(null, r);
			}
			i = t.instance, o = i.getAttribute("data-precedence"), a = n.get(o) || r, a === r && n.set(null, i), n.set(o, i), this.count++, r = Yf.bind(this), i.addEventListener("load", r), i.addEventListener("error", r), a ? a.parentNode.insertBefore(i, a.nextSibling) : (e = e.nodeType === 9 ? e.head : e, e.insertBefore(i, e.firstChild)), t.state.loading |= 4;
		}
	}
	var $f = {
		$$typeof: C,
		Provider: null,
		Consumer: null,
		_currentValue: le,
		_currentValue2: le,
		_threadCount: 0
	};
	function ep(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = it(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = it(0), this.hiddenUpdates = it(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function tp(e, t, n, r, i, a, o, s, c, l, u, d) {
		return e = new ep(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = fi(3, null, null, t), e.current = a, a.stateNode = e, t = da(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: t
		}, Wa(a), e;
	}
	function np(e) {
		return e ? (e = ui, e) : ui;
	}
	function rp(e, t, n, r, i, a) {
		i = np(i), r.context === null ? r.context = i : r.pendingContext = i, r = Ka(t), r.payload = { element: n }, a = a === void 0 ? null : a, a !== null && (r.callback = a), n = qa(e, r, t), n !== null && (bu(n, e, t), Ja(n, e, t));
	}
	function ip(e, t) {
		if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function ap(e, t) {
		ip(e, t), (e = e.alternate) && ip(e, t);
	}
	function op(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = si(e, 67108864);
			t !== null && bu(t, e, 67108864), ap(e, 67108864);
		}
	}
	function sp(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = vu();
			t = ut(t);
			var n = si(e, t);
			n !== null && bu(n, e, t), ap(e, t);
		}
	}
	var cp = !0;
	function lp(e, t, n, r) {
		var i = D.T;
		D.T = null;
		var a = O.p;
		try {
			O.p = 2, dp(e, t, n, r);
		} finally {
			O.p = a, D.T = i;
		}
	}
	function up(e, t, n, r) {
		var i = D.T;
		D.T = null;
		var a = O.p;
		try {
			O.p = 8, dp(e, t, n, r);
		} finally {
			O.p = a, D.T = i;
		}
	}
	function dp(e, t, n, r) {
		if (cp) {
			var i = fp(r);
			if (i === null) Od(e, t, r, pp, n), wp(e, r);
			else if (Ep(i, e, t, n, r)) r.stopPropagation();
			else if (wp(e, r), t & 4 && -1 < Cp.indexOf(e)) {
				for (; i !== null;) {
					var a = Tt(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if (a = a.stateNode, a.current.memoizedState.isDehydrated) {
								var o = $e(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - Ke(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									cd(a), !(B & 6) && (ou = Pe() + 500, ld(0, !1));
								}
							}
							break;
						case 31:
						case 13: s = si(a, 2), s !== null && bu(s, a, 2), Tu(), ap(a, 2);
					}
					if (a = fp(r), a === null && Od(e, t, r, pp, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else Od(e, t, r, null, n);
		}
	}
	function fp(e) {
		return e = cn(e), mp(e);
	}
	var pp = null;
	function mp(e) {
		if (pp = null, e = wt(e), e !== null) {
			var t = o(e);
			if (t === null) e = null;
			else {
				var n = t.tag;
				if (n === 13) {
					if (e = s(t), e !== null) return e;
					e = null;
				} else if (n === 31) {
					if (e = c(t), e !== null) return e;
					e = null;
				} else if (n === 3) {
					if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
					e = null;
				} else t !== e && (e = null);
			}
		}
		return pp = e, null;
	}
	function hp(e) {
		switch (e) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "resize":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (Fe()) {
				case Ie: return 2;
				case Le: return 8;
				case Re:
				case ze: return 32;
				case Be: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var gp = !1, _p = null, vp = null, yp = null, bp = /* @__PURE__ */ new Map(), xp = /* @__PURE__ */ new Map(), Sp = [], Cp = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function wp(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				_p = null;
				break;
			case "dragenter":
			case "dragleave":
				vp = null;
				break;
			case "mouseover":
			case "mouseout":
				yp = null;
				break;
			case "pointerover":
			case "pointerout":
				bp.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": xp.delete(t.pointerId);
		}
	}
	function Tp(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = Tt(t), t !== null && op(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
	}
	function Ep(e, t, n, r, i) {
		switch (t) {
			case "focusin": return _p = Tp(_p, e, t, n, r, i), !0;
			case "dragenter": return vp = Tp(vp, e, t, n, r, i), !0;
			case "mouseover": return yp = Tp(yp, e, t, n, r, i), !0;
			case "pointerover":
				var a = i.pointerId;
				return bp.set(a, Tp(bp.get(a) || null, e, t, n, r, i)), !0;
			case "gotpointercapture": return a = i.pointerId, xp.set(a, Tp(xp.get(a) || null, e, t, n, r, i)), !0;
		}
		return !1;
	}
	function Dp(e) {
		var t = wt(e.target);
		if (t !== null) {
			var n = o(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = s(n), t !== null) {
						e.blockedOn = t, pt(e.priority, function() {
							sp(n);
						});
						return;
					}
				} else if (t === 31) {
					if (t = c(n), t !== null) {
						e.blockedOn = t, pt(e.priority, function() {
							sp(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function Op(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = fp(e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				sn = r, n.target.dispatchEvent(r), sn = null;
			} else return t = Tt(n), t !== null && op(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function $(e, t, n) {
		Op(e) && n.delete(t);
	}
	function kp() {
		gp = !1, _p !== null && Op(_p) && (_p = null), vp !== null && Op(vp) && (vp = null), yp !== null && Op(yp) && (yp = null), bp.forEach($), xp.forEach($);
	}
	function Ap(e, n) {
		e.blockedOn === n && (e.blockedOn = null, gp || (gp = !0, t.unstable_scheduleCallback(t.unstable_NormalPriority, kp)));
	}
	var jp = null;
	function Mp(e) {
		jp !== e && (jp = e, t.unstable_scheduleCallback(t.unstable_NormalPriority, function() {
			jp === e && (jp = null);
			for (var t = 0; t < e.length; t += 3) {
				var n = e[t], r = e[t + 1], i = e[t + 2];
				if (typeof r != "function") {
					if (mp(r || n) === null) continue;
					break;
				}
				var a = Tt(n);
				a !== null && (e.splice(t, 3), t -= 3, ks(a, {
					pending: !0,
					data: i,
					method: n.method,
					action: r
				}, r, i));
			}
		}));
	}
	function Np(e) {
		function t(t) {
			return Ap(t, e);
		}
		_p !== null && Ap(_p, e), vp !== null && Ap(vp, e), yp !== null && Ap(yp, e), bp.forEach(t), xp.forEach(t);
		for (var n = 0; n < Sp.length; n++) {
			var r = Sp[n];
			r.blockedOn === e && (r.blockedOn = null);
		}
		for (; 0 < Sp.length && (n = Sp[0], n.blockedOn === null);) Dp(n), n.blockedOn === null && Sp.shift();
		if (n = (e.ownerDocument || e).$$reactFormReplay, n != null) for (r = 0; r < n.length; r += 3) {
			var i = n[r], a = n[r + 1], o = i[gt] || null;
			if (typeof a == "function") o || Mp(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[gt] || null) s = o.formAction;
					else if (mp(i) !== null) continue;
				} else s = o.action;
				typeof s == "function" ? n[r + 1] = s : (n.splice(r, 3), r -= 3), Mp(n);
			}
		}
	}
	function Pp() {
		function e(e) {
			e.canIntercept && e.info === "react-transition" && e.intercept({
				handler: function() {
					return new Promise(function(e) {
						return i = e;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function t() {
			i !== null && (i(), i = null), r || setTimeout(n, 20);
		}
		function n() {
			if (!r && !navigation.transition) {
				var e = navigation.currentEntry;
				e && e.url != null && navigation.navigate(e.url, {
					state: e.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if (typeof navigation == "object") {
			var r = !1, i = null;
			return navigation.addEventListener("navigate", e), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(n, 100), function() {
				r = !0, navigation.removeEventListener("navigate", e), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), i !== null && (i(), i = null);
			};
		}
	}
	function Fp(e) {
		this._internalRoot = e;
	}
	Ip.prototype.render = Fp.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(i(409));
		var n = t.current;
		rp(n, vu(), e, t, null, null);
	}, Ip.prototype.unmount = Fp.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			rp(e.current, 2, null, e, null, null), Tu(), t[_t] = null;
		}
	};
	function Ip(e) {
		this._internalRoot = e;
	}
	Ip.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = ft();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < Sp.length && t !== 0 && t < Sp[n].priority; n++);
			Sp.splice(n, 0, e), n === 0 && Dp(e);
		}
	};
	var Lp = n.version;
	if (Lp !== "19.2.8") throw Error(i(527, Lp, "19.2.8"));
	O.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(i(188)) : (e = Object.keys(e).join(","), Error(i(268, e)));
		return e = d(t), e = e === null ? null : p(e), e = e === null ? null : e.stateNode, e;
	};
	var Rp = {
		bundleType: 0,
		version: "19.2.8",
		rendererPackageName: "react-dom",
		currentDispatcherRef: D,
		reconcilerVersion: "19.2.8"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var zp = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!zp.isDisabled && zp.supportsFiber) try {
			Ue = zp.inject(Rp), We = zp;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!a(e)) throw Error(i(299));
		var n = !1, r = "", o = Qs, s = $s, c = ec;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (o = t.onUncaughtError), t.onCaughtError !== void 0 && (s = t.onCaughtError), t.onRecoverableError !== void 0 && (c = t.onRecoverableError)), t = tp(e, 1, !1, null, null, n, r, null, o, s, c, Pp), e[_t] = t.current, Ed(e), new Fp(t);
	};
})), g = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = h();
})), _ = (e) => e.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase(), v = (...e) => e.filter((e, t, n) => !!e && e.trim() !== "" && n.indexOf(e) === t).join(" ").trim(), y = {
	xmlns: "http://www.w3.org/2000/svg",
	width: 24,
	height: 24,
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: 2,
	strokeLinecap: "round",
	strokeLinejoin: "round"
}, b = /* @__PURE__ */ c(f()), x = (0, b.forwardRef)(({ color: e = "currentColor", size: t = 24, strokeWidth: n = 2, absoluteStrokeWidth: r, className: i = "", children: a, iconNode: o, ...s }, c) => (0, b.createElement)("svg", {
	ref: c,
	...y,
	width: t,
	height: t,
	stroke: e,
	strokeWidth: r ? Number(n) * 24 / Number(t) : n,
	className: v("lucide", i),
	...s
}, [...o.map(([e, t]) => (0, b.createElement)(e, t)), ...Array.isArray(a) ? a : [a]])), S = (e, t) => {
	let n = (0, b.forwardRef)(({ className: n, ...r }, i) => (0, b.createElement)(x, {
		ref: i,
		iconNode: t,
		className: v(`lucide-${_(e)}`, n),
		...r
	}));
	return n.displayName = `${e}`, n;
}, C = S("Activity", [["path", {
	d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
	key: "169zse"
}]]), w = S("ArrowDown", [["path", {
	d: "M12 5v14",
	key: "s699le"
}], ["path", {
	d: "m19 12-7 7-7-7",
	key: "1idqje"
}]]), ee = S("ArrowLeftRight", [
	["path", {
		d: "M8 3 4 7l4 4",
		key: "9rb6wj"
	}],
	["path", {
		d: "M4 7h16",
		key: "6tx8e3"
	}],
	["path", {
		d: "m16 21 4-4-4-4",
		key: "siv7j2"
	}],
	["path", {
		d: "M20 17H4",
		key: "h6l3hr"
	}]
]), T = S("ArrowRight", [["path", {
	d: "M5 12h14",
	key: "1ays0h"
}], ["path", {
	d: "m12 5 7 7-7 7",
	key: "xquz4c"
}]]), te = S("ArrowUpRight", [["path", {
	d: "M7 7h10v10",
	key: "1tivn9"
}], ["path", {
	d: "M7 17 17 7",
	key: "1vkiza"
}]]), ne = S("ArrowUp", [["path", {
	d: "m5 12 7-7 7 7",
	key: "hav0vg"
}], ["path", {
	d: "M12 19V5",
	key: "x0mq9r"
}]]), re = S("Bot", [
	["path", {
		d: "M12 8V4H8",
		key: "hb8ula"
	}],
	["rect", {
		width: "16",
		height: "12",
		x: "4",
		y: "8",
		rx: "2",
		key: "enze0r"
	}],
	["path", {
		d: "M2 14h2",
		key: "vft8re"
	}],
	["path", {
		d: "M20 14h2",
		key: "4cs60a"
	}],
	["path", {
		d: "M15 13v2",
		key: "1xurst"
	}],
	["path", {
		d: "M9 13v2",
		key: "rq6x2g"
	}]
]), ie = S("Box", [
	["path", {
		d: "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",
		key: "hh9hay"
	}],
	["path", {
		d: "m3.3 7 8.7 5 8.7-5",
		key: "g66t2b"
	}],
	["path", {
		d: "M12 22V12",
		key: "d0xqtd"
	}]
]), ae = S("Braces", [["path", {
	d: "M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1",
	key: "ezmyqa"
}], ["path", {
	d: "M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1",
	key: "e1hn23"
}]]), oe = S("ChartColumn", [
	["path", {
		d: "M3 3v16a2 2 0 0 0 2 2h16",
		key: "c24i48"
	}],
	["path", {
		d: "M18 17V9",
		key: "2bz60n"
	}],
	["path", {
		d: "M13 17V5",
		key: "1frdt8"
	}],
	["path", {
		d: "M8 17v-3",
		key: "17ska0"
	}]
]), se = S("Check", [["path", {
	d: "M20 6 9 17l-5-5",
	key: "1gmf2c"
}]]), ce = S("ChevronDown", [["path", {
	d: "m6 9 6 6 6-6",
	key: "qrunsl"
}]]), E = S("ChevronRight", [["path", {
	d: "m9 18 6-6-6-6",
	key: "mthhwq"
}]]), D = S("CircleDot", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "1",
	key: "41hilf"
}]]), O = S("Circle", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}]]), le = S("Command", [["path", {
	d: "M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3",
	key: "11bfej"
}]]), ue = S("Contrast", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}], ["path", {
	d: "M12 18a6 6 0 0 0 0-12v12z",
	key: "j4l70d"
}]]), de = S("Expand", [
	["path", {
		d: "m21 21-6-6m6 6v-4.8m0 4.8h-4.8",
		key: "1c15vz"
	}],
	["path", {
		d: "M3 16.2V21m0 0h4.8M3 21l6-6",
		key: "1fsnz2"
	}],
	["path", {
		d: "M21 7.8V3m0 0h-4.8M21 3l-6 6",
		key: "hawz9i"
	}],
	["path", {
		d: "M3 7.8V3m0 0h4.8M3 3l6 6",
		key: "u9ee12"
	}]
]), fe = S("Flag", [["path", {
	d: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z",
	key: "i9b6wo"
}], ["line", {
	x1: "4",
	x2: "4",
	y1: "22",
	y2: "15",
	key: "1cm3nv"
}]]), pe = S("FlaskConical", [
	["path", {
		d: "M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2",
		key: "pzvekw"
	}],
	["path", {
		d: "M8.5 2h7",
		key: "csnxdl"
	}],
	["path", {
		d: "M7 16h10",
		key: "wp8him"
	}]
]), k = S("Gauge", [["path", {
	d: "m12 14 4-4",
	key: "9kzdfg"
}], ["path", {
	d: "M3.34 19a10 10 0 1 1 17.32 0",
	key: "19p75a"
}]]), me = S("GitBranch", [
	["line", {
		x1: "6",
		x2: "6",
		y1: "3",
		y2: "15",
		key: "17qcm7"
	}],
	["circle", {
		cx: "18",
		cy: "6",
		r: "3",
		key: "1h7g24"
	}],
	["circle", {
		cx: "6",
		cy: "18",
		r: "3",
		key: "fqmcym"
	}],
	["path", {
		d: "M18 9a9 9 0 0 1-9 9",
		key: "n2h4wq"
	}]
]), he = S("Hand", [
	["path", {
		d: "M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2",
		key: "1fvzgz"
	}],
	["path", {
		d: "M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2",
		key: "1kc0my"
	}],
	["path", {
		d: "M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8",
		key: "10h0bg"
	}],
	["path", {
		d: "M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15",
		key: "1s1gnw"
	}]
]), ge = S("History", [
	["path", {
		d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
		key: "1357e3"
	}],
	["path", {
		d: "M3 3v5h5",
		key: "1xhq8a"
	}],
	["path", {
		d: "M12 7v5l4 2",
		key: "1fdv2h"
	}]
]), _e = S("Info", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M12 16v-4",
		key: "1dtifu"
	}],
	["path", {
		d: "M12 8h.01",
		key: "e9boi3"
	}]
]), ve = S("Layers3", [
	["path", {
		d: "m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z",
		key: "8b97xw"
	}],
	["path", {
		d: "m6.08 9.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59",
		key: "1e5n1m"
	}],
	["path", {
		d: "m6.08 14.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59",
		key: "1iwflc"
	}]
]), ye = S("LayoutGrid", [
	["rect", {
		width: "7",
		height: "7",
		x: "3",
		y: "3",
		rx: "1",
		key: "1g98yp"
	}],
	["rect", {
		width: "7",
		height: "7",
		x: "14",
		y: "3",
		rx: "1",
		key: "6d4xhi"
	}],
	["rect", {
		width: "7",
		height: "7",
		x: "14",
		y: "14",
		rx: "1",
		key: "nxv5o0"
	}],
	["rect", {
		width: "7",
		height: "7",
		x: "3",
		y: "14",
		rx: "1",
		key: "1bb6yr"
	}]
]), be = S("ListChecks", [
	["path", {
		d: "m3 17 2 2 4-4",
		key: "1jhpwq"
	}],
	["path", {
		d: "m3 7 2 2 4-4",
		key: "1obspn"
	}],
	["path", {
		d: "M13 6h8",
		key: "15sg57"
	}],
	["path", {
		d: "M13 12h8",
		key: "h98zly"
	}],
	["path", {
		d: "M13 18h8",
		key: "oe0vm4"
	}]
]), xe = S("Maximize2", [
	["polyline", {
		points: "15 3 21 3 21 9",
		key: "mznyad"
	}],
	["polyline", {
		points: "9 21 3 21 3 15",
		key: "1avn1i"
	}],
	["line", {
		x1: "21",
		x2: "14",
		y1: "3",
		y2: "10",
		key: "ota7mn"
	}],
	["line", {
		x1: "3",
		x2: "10",
		y1: "21",
		y2: "14",
		key: "1atl0r"
	}]
]), Se = S("Menu", [
	["line", {
		x1: "4",
		x2: "20",
		y1: "12",
		y2: "12",
		key: "1e0a9i"
	}],
	["line", {
		x1: "4",
		x2: "20",
		y1: "6",
		y2: "6",
		key: "1owob3"
	}],
	["line", {
		x1: "4",
		x2: "20",
		y1: "18",
		y2: "18",
		key: "yk5zj1"
	}]
]), Ce = S("MessageSquare", [["path", {
	d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
	key: "1lielz"
}]]), we = S("Minimize2", [
	["polyline", {
		points: "4 14 10 14 10 20",
		key: "11kfnr"
	}],
	["polyline", {
		points: "20 10 14 10 14 4",
		key: "rlmsce"
	}],
	["line", {
		x1: "14",
		x2: "21",
		y1: "10",
		y2: "3",
		key: "o5lafz"
	}],
	["line", {
		x1: "3",
		x2: "10",
		y1: "21",
		y2: "14",
		key: "1atl0r"
	}]
]), Te = S("OctagonX", [
	["path", {
		d: "m15 9-6 6",
		key: "1uzhvr"
	}],
	["path", {
		d: "M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z",
		key: "2d38gg"
	}],
	["path", {
		d: "m9 9 6 6",
		key: "z0biqf"
	}]
]), Ee = S("PanelLeftClose", [
	["rect", {
		width: "18",
		height: "18",
		x: "3",
		y: "3",
		rx: "2",
		key: "afitv7"
	}],
	["path", {
		d: "M9 3v18",
		key: "fh3hqa"
	}],
	["path", {
		d: "m16 15-3-3 3-3",
		key: "14y99z"
	}]
]), De = S("PanelLeftOpen", [
	["rect", {
		width: "18",
		height: "18",
		x: "3",
		y: "3",
		rx: "2",
		key: "afitv7"
	}],
	["path", {
		d: "M9 3v18",
		key: "fh3hqa"
	}],
	["path", {
		d: "m14 9 3 3-3 3",
		key: "8010ee"
	}]
]), Oe = S("Pause", [["rect", {
	x: "14",
	y: "4",
	width: "4",
	height: "16",
	rx: "1",
	key: "zuxfzm"
}], ["rect", {
	x: "6",
	y: "4",
	width: "4",
	height: "16",
	rx: "1",
	key: "1okwgv"
}]]), ke = S("Play", [["polygon", {
	points: "6 3 20 12 6 21 6 3",
	key: "1oa8hb"
}]]), Ae = S("Radar", [
	["path", {
		d: "M19.07 4.93A10 10 0 0 0 6.99 3.34",
		key: "z3du51"
	}],
	["path", {
		d: "M4 6h.01",
		key: "oypzma"
	}],
	["path", {
		d: "M2.29 9.62A10 10 0 1 0 21.31 8.35",
		key: "qzzz0"
	}],
	["path", {
		d: "M16.24 7.76A6 6 0 1 0 8.23 16.67",
		key: "1yjesh"
	}],
	["path", {
		d: "M12 18h.01",
		key: "mhygvu"
	}],
	["path", {
		d: "M17.99 11.66A6 6 0 0 1 15.77 16.67",
		key: "1u2y91"
	}],
	["circle", {
		cx: "12",
		cy: "12",
		r: "2",
		key: "1c9p78"
	}],
	["path", {
		d: "m13.41 10.59 5.66-5.66",
		key: "mhq4k0"
	}]
]), je = S("RotateCcw", [["path", {
	d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
	key: "1357e3"
}], ["path", {
	d: "M3 3v5h5",
	key: "1xhq8a"
}]]), Me = S("RotateCw", [["path", {
	d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8",
	key: "1p45f6"
}], ["path", {
	d: "M21 3v5h-5",
	key: "1q7to0"
}]]), Ne = S("Search", [["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}], ["path", {
	d: "m21 21-4.3-4.3",
	key: "1qie3q"
}]]), Pe = S("ShieldAlert", [
	["path", {
		d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
		key: "oel41y"
	}],
	["path", {
		d: "M12 8v4",
		key: "1got3b"
	}],
	["path", {
		d: "M12 16h.01",
		key: "1drbdi"
	}]
]), Fe = S("ShieldCheck", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]), Ie = S("Shield", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}]]), Le = S("SlidersHorizontal", [
	["line", {
		x1: "21",
		x2: "14",
		y1: "4",
		y2: "4",
		key: "obuewd"
	}],
	["line", {
		x1: "10",
		x2: "3",
		y1: "4",
		y2: "4",
		key: "1q6298"
	}],
	["line", {
		x1: "21",
		x2: "12",
		y1: "12",
		y2: "12",
		key: "1iu8h1"
	}],
	["line", {
		x1: "8",
		x2: "3",
		y1: "12",
		y2: "12",
		key: "ntss68"
	}],
	["line", {
		x1: "21",
		x2: "16",
		y1: "20",
		y2: "20",
		key: "14d8ph"
	}],
	["line", {
		x1: "12",
		x2: "3",
		y1: "20",
		y2: "20",
		key: "m0wm8r"
	}],
	["line", {
		x1: "14",
		x2: "14",
		y1: "2",
		y2: "6",
		key: "14e1ph"
	}],
	["line", {
		x1: "8",
		x2: "8",
		y1: "10",
		y2: "14",
		key: "1i6ji0"
	}],
	["line", {
		x1: "16",
		x2: "16",
		y1: "18",
		y2: "22",
		key: "1lctlv"
	}]
]), Re = S("Terminal", [["polyline", {
	points: "4 17 10 11 4 5",
	key: "akl6gq"
}], ["line", {
	x1: "12",
	x2: "20",
	y1: "19",
	y2: "19",
	key: "q2wloq"
}]]), ze = S("UserRound", [["circle", {
	cx: "12",
	cy: "8",
	r: "5",
	key: "1hypcn"
}], ["path", {
	d: "M20 21a8 8 0 0 0-16 0",
	key: "rfgkzh"
}]]), Be = S("Workflow", [
	["rect", {
		width: "8",
		height: "8",
		x: "3",
		y: "3",
		rx: "2",
		key: "by2w9f"
	}],
	["path", {
		d: "M7 11v4a2 2 0 0 0 2 2h4",
		key: "xkn7yn"
	}],
	["rect", {
		width: "8",
		height: "8",
		x: "13",
		y: "13",
		rx: "2",
		key: "1cgmvn"
	}]
]), Ve = S("Wrench", [["path", {
	d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
	key: "cbrjhi"
}]]), He = S("X", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]), Ue = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.fragment");
	function r(e, n, r) {
		var i = null;
		if (r !== void 0 && (i = "" + r), n.key !== void 0 && (i = "" + n.key), "key" in n) for (var a in r = {}, n) a !== "key" && (r[a] = n[a]);
		else r = n;
		return n = r.ref, {
			$$typeof: t,
			type: e,
			key: i,
			ref: n === void 0 ? null : n,
			props: r
		};
	}
	e.Fragment = n, e.jsx = r, e.jsxs = r;
})), We = /* @__PURE__ */ o(((e, t) => {
	t.exports = Ue();
})), Ge = /* @__PURE__ */ (0, b.createContext)({});
// node_modules/framer-motion/dist/es/utils/use-constant.mjs
function Ke(e) {
	let t = (0, b.useRef)(null);
	return t.current === null && (t.current = e()), t.current;
}
// node_modules/framer-motion/dist/es/utils/use-isomorphic-effect.mjs
var qe = typeof window < "u" ? b.useLayoutEffect : b.useEffect, Je = /* @__PURE__ */ (0, b.createContext)(null);
// node_modules/motion-utils/dist/es/array.mjs
function Ye(e, t) {
	e.indexOf(t) === -1 && e.push(t);
}
function Xe(e, t) {
	let n = e.indexOf(t);
	n > -1 && e.splice(n, 1);
}
// node_modules/motion-utils/dist/es/clamp.mjs
var Ze = (e, t, n) => n > t ? t : n < e ? e : n, Qe = {}, $e = (e) => /^-?(?:\d+(?:\.\d+)?|\.\d+)$/u.test(e), et = (e) => typeof e == "object" && !!e, tt = (e) => /^0[^.\s]+$/u.test(e);
// node_modules/motion-utils/dist/es/memo.mjs
/*#__NO_SIDE_EFFECTS__*/
function nt(e) {
	let t;
	return () => (t === void 0 && (t = e()), t);
}
// node_modules/motion-utils/dist/es/noop.mjs
var rt = /* @__NO_SIDE_EFFECTS__ */ (e) => e, it = (...e) => e.reduce((e, t) => (n) => t(e(n))), at = /* @__NO_SIDE_EFFECTS__ */ (e, t, n) => {
	let r = t - e;
	return r ? (n - e) / r : 1;
}, ot = class {
	constructor() {
		this.subscriptions = [];
	}
	add(e) {
		return Ye(this.subscriptions, e), () => this.remove(e);
	}
	remove(e) {
		Xe(this.subscriptions, e);
	}
	notify(e, t, n) {
		let r = this.subscriptions.length;
		if (r) {
			if (r === 1) this.subscriptions[0](e, t, n);
			else for (let i = 0; i < r; i++) {
				let r = this.subscriptions[i];
				r && r(e, t, n);
			}
		}
	}
	getSize() {
		return this.subscriptions.length;
	}
	clear() {
		this.subscriptions.length = 0;
	}
}, st = /* @__NO_SIDE_EFFECTS__ */ (e) => e * 1e3, ct = /* @__NO_SIDE_EFFECTS__ */ (e) => e / 1e3, lt = /* @__NO_SIDE_EFFECTS__ */ (e, t) => t ? 1e3 / t * e : 0, ut = (e, t, n) => e * (3 * (1 - e) * ((1 - e) * t + e * n) + e * e);
/*#__NO_SIDE_EFFECTS__*/
function dt(e, t, n, r) {
	return e === t && n === r ? rt : (i) => {
		let a = 0, o = 1, s = i;
		for (let t = 0;; t++) {
			s >= a && s <= o || (s = (a + o) / 2);
			let r = ut(s, e, n) - i;
			if (r * r < 1e-28 || t === 40) break;
			r > 0 ? o = s : a = s, s -= r * 1e-7 / (ut(s + 1e-7, e, n) - i - r);
		}
		return ut(s, t, r);
	};
}
// node_modules/motion-utils/dist/es/easing/modifiers/mirror.mjs
var ft = /* @__NO_SIDE_EFFECTS__ */ (e) => (t) => t <= .5 ? e(2 * t) / 2 : (2 - e(2 * (1 - t))) / 2, pt = /* @__NO_SIDE_EFFECTS__ */ (e) => (t) => 1 - e(1 - t), mt = /*@__PURE__*/ dt(.33, 1.53, .69, .99), ht = /*@__PURE__*/ pt(mt), gt = /*@__PURE__*/ ft(ht), _t = (e) => e >= 1 ? 1 : (e *= 2) < 1 ? .5 * ht(e) : .5 * (2 - 2 ** (-10 * (e - 1))), vt = (e) => 1 - Math.sin(Math.acos(e)), yt = /* @__PURE__ */ pt(vt), bt = /* @__PURE__ */ ft(vt), xt = /*@__PURE__*/ dt(.42, 0, 1, 1), St = /*@__PURE__*/ dt(0, 0, .58, 1), Ct = /*@__PURE__*/ dt(.42, 0, .58, 1), wt = /* @__NO_SIDE_EFFECTS__ */ (e) => Array.isArray(e) && typeof e[0] != "number", Tt = /* @__NO_SIDE_EFFECTS__ */ (e) => Array.isArray(e) && typeof e[0] == "number", Et = {
	linear: rt,
	easeIn: xt,
	easeInOut: Ct,
	easeOut: St,
	circIn: vt,
	circInOut: bt,
	circOut: yt,
	backIn: ht,
	backInOut: gt,
	backOut: mt,
	anticipate: _t
}, Dt = (e) => typeof e == "string", Ot = (e) => {
	if (/* @__PURE__ */ Tt(e)) {
		let [t, n, r, i] = e;
		return /* @__PURE__ */ dt(t, n, r, i);
	}
	return Dt(e) ? Et[e] : e;
}, kt = {
	delta: 0,
	timestamp: 0,
	isProcessing: !1
}, At;
function jt() {
	At = void 0;
}
var A = {
	now: () => (At === void 0 && A.set(kt.isProcessing || Qe.useManualTiming ? kt.timestamp : performance.now()), At),
	set: (e) => {
		At = e, queueMicrotask(jt);
	}
}, Mt = (e) => Math.round(e * 1e5) / 1e5, Nt = (e) => (t) => typeof t == "string" && t.startsWith(e), Pt = /*@__PURE__*/ Nt("--"), Ft = /*@__PURE__*/ Nt("var(--"), It = (e) => Ft(e) ? Lt.test(e.split("/*")[0].trim()) : !1, Lt = /var\(--(?:[\w-]+\s*|[\w-]+\s*,(?:\s*[^)(\s]|\s*\((?:[^)(]|\([^)(]*\))*\))+\s*)\)$/iu;
function Rt(e) {
	return typeof e == "string" && e.split("/*")[0].includes("var(--");
}
// node_modules/motion-dom/dist/es/value/types/numbers/index.mjs
var zt = {
	test: (e) => typeof e == "number",
	parse: parseFloat,
	transform: (e) => e
}, Bt = {
	...zt,
	transform: (e) => Ze(0, 1, e)
}, Vt = {
	...zt,
	default: 1
}, Ht = /-?(?:\d+(?:\.\d+)?|\.\d+)/gu;
// node_modules/motion-dom/dist/es/value/types/utils/is-nullish.mjs
function Ut(e) {
	return e == null;
}
// node_modules/motion-dom/dist/es/value/types/utils/single-color-regex.mjs
var Wt = /^(?:#[\da-f]{3,8}|(?:rgb|hsl)a?\((?:-?[\d.]+%?[,\s]+){2}-?[\d.]+%?\s*(?:[,/]\s*)?(?:\b\d+(?:\.\d+)?|\.\d+)?%?\))$/iu, Gt = (e, t) => (n) => !!(typeof n == "string" && Wt.test(n) && n.startsWith(e) || t && !Ut(n) && Object.prototype.hasOwnProperty.call(n, t)), Kt = (e, t, n) => (r) => {
	if (typeof r != "string") return r;
	let [i, a, o, s] = r.match(Ht);
	return {
		[e]: parseFloat(i),
		[t]: parseFloat(a),
		[n]: parseFloat(o),
		alpha: s === void 0 ? 1 : parseFloat(s)
	};
}, qt = (e) => Ze(0, 255, e), Jt = {
	...zt,
	transform: (e) => Math.round(qt(e))
}, Yt = {
	test: /*@__PURE__*/ Gt("rgb", "red"),
	parse: /*@__PURE__*/ Kt("red", "green", "blue"),
	transform: ({ red: e, green: t, blue: n, alpha: r = 1 }) => "rgba(" + Jt.transform(e) + ", " + Jt.transform(t) + ", " + Jt.transform(n) + ", " + Mt(Bt.transform(r)) + ")"
}, Xt = (e, t, n) => {
	let r = e.substring(1 + t * n, 1 + (t + 1) * n);
	return n > 1 ? r : r + r;
};
function Zt(e) {
	let t = e.length > 5 ? 2 : 1, n = Xt(e, 3, t);
	return {
		red: parseInt(Xt(e, 0, t), 16),
		green: parseInt(Xt(e, 1, t), 16),
		blue: parseInt(Xt(e, 2, t), 16),
		alpha: n ? parseInt(n, 16) / 255 : 1
	};
}
var Qt = {
	test: /*@__PURE__*/ Gt("#"),
	parse: Zt,
	transform: Yt.transform
}, $t = /* @__NO_SIDE_EFFECTS__ */ (e) => ({
	test: (t) => typeof t == "string" && t.endsWith(e) && t.split(" ").length === 1,
	parse: parseFloat,
	transform: (t) => `${t}${e}`
}), en = /*@__PURE__*/ $t("deg"), tn = /*@__PURE__*/ $t("%"), j = /*@__PURE__*/ $t("px"), nn = /*@__PURE__*/ $t("vh"), rn = /*@__PURE__*/ $t("vw"), an = {
	...tn,
	parse: (e) => tn.parse(e) / 100,
	transform: (e) => tn.transform(e * 100)
}, on = {
	test: /*@__PURE__*/ Gt("hsl", "hue"),
	parse: /*@__PURE__*/ Kt("hue", "saturation", "lightness"),
	transform: ({ hue: e, saturation: t, lightness: n, alpha: r = 1 }) => "hsla(" + Math.round(e) + ", " + tn.transform(Mt(t)) + ", " + tn.transform(Mt(n)) + ", " + Mt(Bt.transform(r)) + ")"
}, M = {
	test: (e) => Yt.test(e) || Qt.test(e) || on.test(e),
	parse: (e) => Yt.test(e) ? Yt.parse(e) : on.test(e) ? on.parse(e) : Qt.parse(e),
	transform: (e) => typeof e == "string" ? e : e.hasOwnProperty("red") ? Yt.transform(e) : on.transform(e),
	getAnimatableNone: (e) => {
		let t = M.parse(e);
		return t.alpha = 0, M.transform(t);
	}
}, sn = /(?:#[\da-f]{3,8}|(?:rgb|hsl)a?\((?:-?[\d.]+%?[,\s]+){2}-?[\d.]+%?\s*(?:[,/]\s*)?(?:\b\d+(?:\.\d+)?|\.\d+)?%?\))/giu, cn = /*@__PURE__*/ new RegExp(Ht.source), ln = /*@__PURE__*/ new RegExp(sn.source, "i");
function un(e) {
	return isNaN(e) && typeof e == "string" && (cn.test(e) || ln.test(e));
}
var dn = "number", fn = "color", pn = "var", mn = "var(", hn = "${}", gn = /var\s*\(\s*--(?:[\w-]+\s*|[\w-]+\s*,(?:\s*[^)(\s]|\s*\((?:[^)(]|\([^)(]*\))*\))+\s*)\)|#[\da-f]{3,8}|(?:rgb|hsl)a?\((?:-?[\d.]+%?[,\s]+){2}-?[\d.]+%?\s*(?:[,/]\s*)?(?:\b\d+(?:\.\d+)?|\.\d+)?%?\)|-?(?:\d+(?:\.\d+)?|\.\d+)(?![a-z]*\()/giu;
function _n(e) {
	let t = e.toString();
	return cn.test(t) || ln.test(t);
}
function vn(e) {
	let t = e.toString(), n = [], r = {
		color: [],
		number: [],
		var: []
	}, i = [], a = 0;
	return {
		values: n,
		split: t.replace(gn, (e) => (M.test(e) ? (r.color.push(a), i.push(fn), n.push(M.parse(e))) : e.startsWith(mn) ? (r.var.push(a), i.push(pn), n.push(e)) : (r.number.push(a), i.push(dn), n.push(parseFloat(e))), ++a, hn)).split(hn),
		indexes: r,
		types: i
	};
}
function yn(e) {
	return vn(e).values;
}
function bn({ split: e, types: t }) {
	let n = e.length;
	return (r) => {
		let i = "";
		for (let a = 0; a < n; a++) if (i += e[a], r[a] !== void 0) {
			let e = t[a];
			i += e === dn ? Mt(r[a]) : e === fn ? M.transform(r[a]) : r[a];
		}
		return i;
	};
}
function xn(e) {
	return bn(vn(e));
}
var Sn = (e) => typeof e == "number" ? 0 : M.test(e) ? M.getAnimatableNone(e) : e, Cn = (e, t) => typeof e == "number" ? t?.trim().endsWith("/") ? e : 0 : Sn(e);
function wn(e) {
	let t = vn(e);
	return bn(t)(t.values.map((e, n) => Cn(e, t.split[n])));
}
var Tn = {
	test: un,
	parse: yn,
	createTransformer: xn,
	getAnimatableNone: wn
};
// node_modules/motion-dom/dist/es/value/types/color/hsla-to-rgba.mjs
function En(e, t, n) {
	return n < 0 && (n += 1), n > 1 && --n, n < 1 / 6 ? e + (t - e) * 6 * n : n < 1 / 2 ? t : n < 2 / 3 ? e + (t - e) * (2 / 3 - n) * 6 : e;
}
function Dn({ hue: e, saturation: t, lightness: n, alpha: r }) {
	e /= 360, t /= 100, n /= 100;
	let i = 0, a = 0, o = 0;
	if (!t) i = a = o = n;
	else {
		let r = n < .5 ? n * (1 + t) : n + t - n * t, s = 2 * n - r;
		i = En(s, r, e + 1 / 3), a = En(s, r, e), o = En(s, r, e - 1 / 3);
	}
	return {
		red: Math.round(i * 255),
		green: Math.round(a * 255),
		blue: Math.round(o * 255),
		alpha: r
	};
}
// node_modules/motion-dom/dist/es/utils/mix/immediate.mjs
function On(e, t) {
	return (n) => n > 0 ? t : e;
}
// node_modules/motion-dom/dist/es/utils/mix/number.mjs
var N = (e, t, n) => e + (t - e) * n, kn = (e, t, n) => {
	let r = e * e, i = n * (t * t - r) + r;
	return i < 0 ? 0 : Math.sqrt(i);
}, An = [
	Qt,
	Yt,
	on
], jn = (e) => An.find((t) => t.test(e));
function Mn(e) {
	let t = jn(e);
	if (!t) return !1;
	let n = t.parse(e);
	return t === on && (n = Dn(n)), n;
}
var Nn = (e, t) => {
	let n = Mn(e), r = Mn(t);
	if (!n || !r) return On(e, t);
	let i = { ...n };
	return (e) => (i.red = kn(n.red, r.red, e), i.green = kn(n.green, r.green, e), i.blue = kn(n.blue, r.blue, e), i.alpha = N(n.alpha, r.alpha, e), Yt.transform(i));
}, Pn = /* @__PURE__ */ new Set(["none", "hidden"]);
function Fn(e, t) {
	return Pn.has(e) ? (n) => n <= 0 ? e : t : (n) => n >= 1 ? t : e;
}
// node_modules/motion-dom/dist/es/utils/mix/complex.mjs
function In(e, t) {
	return (n) => N(e, t, n);
}
function Ln(e) {
	return typeof e == "number" ? In : typeof e == "string" ? It(e) ? On : M.test(e) ? Nn : Vn : Array.isArray(e) ? Rn : typeof e == "object" ? M.test(e) ? Nn : zn : On;
}
function Rn(e, t) {
	let n = [...e], r = n.length, i = e.map((e, n) => Ln(e)(e, t[n]));
	return (e) => {
		for (let t = 0; t < r; t++) n[t] = i[t](e);
		return n;
	};
}
function zn(e, t) {
	let n = {
		...e,
		...t
	}, r = {};
	for (let i in n) e[i] !== void 0 && t[i] !== void 0 && (r[i] = Ln(e[i])(e[i], t[i]));
	return (e) => {
		for (let t in r) n[t] = r[t](e);
		return n;
	};
}
function Bn(e, t) {
	let n = [], r = {
		color: 0,
		var: 0,
		number: 0
	};
	for (let i = 0; i < t.values.length; i++) {
		let a = t.types[i], o = e.indexes[a][r[a]], s = e.values[o] ?? 0;
		n[i] = s, r[a]++;
	}
	return n;
}
var Vn = (e, t) => {
	let n = vn(e), r = vn(t);
	return n.indexes.var.length === r.indexes.var.length && n.indexes.color.length === r.indexes.color.length && n.indexes.number.length >= r.indexes.number.length ? Pn.has(e) && !r.values.length || Pn.has(t) && !n.values.length ? Fn(e, t) : it(Rn(Bn(n, r), r.values), bn(r)) : On(e, t);
}, Hn = /^(-?(?:\d+(?:\.\d*)?|\.\d+))([a-z%]*)$/iu;
function Un(e, t) {
	let n = Hn.exec(e);
	if (!n) return;
	let r = Hn.exec(t);
	if (!r || n[2] !== r[2]) return;
	let i = n[2], a = parseFloat(n[1]), o = parseFloat(r[1]);
	return (e) => Mt(N(a, o, e)) + i;
}
function Wn(e, t, n) {
	if (typeof e == "number" && typeof t == "number" && typeof n == "number") return N(e, t, n);
	if (typeof e == "string" && typeof t == "string") {
		let n = Un(e, t);
		if (n) return n;
	}
	return Ln(e)(e, t);
}
// node_modules/motion-dom/dist/es/frameloop/order.mjs
var Gn = [
	"setup",
	"read",
	"resolveKeyframes",
	"preUpdate",
	"update",
	"preRender",
	"render",
	"postRender"
];
// node_modules/motion-dom/dist/es/frameloop/render-step.mjs
function Kn(e) {
	let t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Set(), r = !1, i = !1, a, o = /* @__PURE__ */ new Set(), s = {
		delta: 0,
		timestamp: 0,
		isProcessing: !1
	};
	function c(t) {
		o.has(t) && (n.add(t), e()), (a = t)(s);
	}
	let l = {
		schedule: (e, i = !1, s = !1) => {
			let c = s && r, l = c ? t : n;
			return i && o.add(e), c && e !== a && l.delete(e), l.add(e), e;
		},
		cancel: (e) => {
			n.delete(e), o.delete(e);
		},
		process: (e) => {
			if (s = e, r) {
				i = !0;
				return;
			}
			r = !0;
			let o = t;
			t = n, n = o, t.forEach(c), t.clear(), a = void 0, r = !1, i && (i = !1, l.process(e));
		}
	};
	return l;
}
// node_modules/motion-dom/dist/es/frameloop/batcher.mjs
var qn = 40;
function Jn(e, t, n = {
	delta: 0,
	timestamp: 0,
	isProcessing: !1
}) {
	let r = !1, i = !0, a = () => r = !0, o = Gn.reduce((e, t) => (e[t] = Kn(a), e), {}), { setup: s, read: c, resolveKeyframes: l, preUpdate: u, update: d, preRender: f, render: p, postRender: m } = o, h = () => {
		let a = Qe.useManualTiming, o = a ? n.timestamp : performance.now();
		r = !1, a || (n.delta = i ? 1e3 / 60 : Math.max(Math.min(o - n.timestamp, qn), 1)), n.timestamp = o, n.isProcessing = !0, s.process(n), c.process(n), l.process(n), u.process(n), d.process(n), f.process(n), p.process(n), m.process(n), n.isProcessing = !1, r && t && (i = !1, e(h));
	}, g = () => {
		r = !0, i = !0, n.isProcessing || e(h);
	};
	return {
		schedule: Gn.reduce((e, t) => {
			let n = o[t];
			return e[t] = (e, t = !1, i = !1) => (r || g(), n.schedule(e, t, i)), e;
		}, {}),
		cancel: (e) => {
			for (let t = 0; t < Gn.length; t++) o[Gn[t]].cancel(e);
		},
		state: n,
		steps: o
	};
}
// node_modules/motion-dom/dist/es/frameloop/frame.mjs
var { schedule: P, cancel: Yn, steps: Xn } = /* @__PURE__ */ Jn(typeof requestAnimationFrame < "u" ? requestAnimationFrame : rt, !0, kt), Zn = (e) => {
	let t = ({ timestamp: t }) => e(t);
	return {
		start: (e = !0) => P.update(t, e),
		stop: () => Yn(t),
		now: () => kt.isProcessing ? kt.timestamp : A.now()
	};
}, Qn = (e, t, n = 10) => {
	let r = "", i = Math.max(Math.round(t / n), 2);
	for (let t = 0; t < i; t++) r += Math.round(e(t / (i - 1)) * 1e4) / 1e4 + ", ";
	return `linear(${r.substring(0, r.length - 2)})`;
}, $n = 2e4;
function er(e, t = 50, n = $n, r) {
	let i = 0, a = e.next(i);
	for (r?.push(a.value); !a.done && i < n;) i += t, a = e.next(i), r?.push(a.value);
	return i >= n ? Infinity : i;
}
// node_modules/motion-dom/dist/es/animation/generators/utils/create-generator-easing.mjs
function tr(e, t = 100, n) {
	let { keyframes: r, velocity: i } = e, a = r && r[r.length - 1] - r[0], o = n({
		...e,
		velocity: i && a ? i * t / a : i,
		keyframes: [0, t]
	}), s = Math.min(er(o), $n);
	return {
		type: "keyframes",
		ease: (e) => o.next(s * e).value / t,
		duration: /* @__PURE__ */ ct(s)
	};
}
// node_modules/motion-dom/dist/es/animation/generators/spring.mjs
var nr = 100, rr = 10, ir = 1, ar = 800, or = .3, sr = .3, cr = .01, lr = 2, ur = .005, dr = .5, fr = .01, pr = 10, mr = .05, hr = (e) => e < 0 ? 1 / Math.max(1 + e, mr) : Math.max(1 - e, mr);
function gr(e, t) {
	if (!(e > 1)) return 1;
	let n = Math.sqrt(e * e - 1), r = e - n, i = e + n, a = 2 * n * Math.exp(-t) * (1 + t);
	return yr((e) => i * Math.exp(-r * e) - r * Math.exp(-i * e) - a, (e) => Math.exp(-i * e) - Math.exp(-r * e), t) / t;
}
function _r(e, t) {
	return e * Math.sqrt(1 - t * t);
}
var vr = 12;
function yr(e, t, n) {
	let r = n;
	for (let n = 1; n < vr; n++) r -= e(r) / t(r);
	return r;
}
var br = .001;
function xr({ duration: e = ar, bounce: t = or }) {
	let n, r, i = hr(t);
	e = Ze(fr, pr, /* @__PURE__ */ ct(e)), i < 1 ? (n = (t) => {
		let n = t * i, r = n * e, a = _r(t, i), o = Math.exp(-r);
		return br - n / a * o;
	}, r = (t) => {
		let r = t * i * e, a = i * i * t * t * e, o = Math.exp(-r), s = _r(t * t, i);
		return (-n(t) + br > 0 ? -1 : 1) * -a * o / s;
	}) : (n = (t) => -.001 + Math.exp(-t * e) * (t * e + 1), r = (t) => Math.exp(-t * e) * (-t * (e * e)));
	let a = 5 / e, o = yr(n, r, a), s = o * gr(i, o * e), c = s * s;
	return {
		stiffness: c,
		damping: i * 2 * Math.sqrt(c),
		duration: /* @__PURE__ */ st(e)
	};
}
var Sr = (e, t) => (t ? e >= 0 : e > 0) && e < Infinity;
function Cr(e, t) {
	if (Sr(e, t)) return e;
}
function wr(e) {
	let t = Cr(e.stiffness), n = Cr(e.damping, !0), r = Cr(e.mass), i = {
		...e,
		stiffness: t ?? nr,
		damping: n ?? rr,
		mass: r ?? ir,
		isResolvedFromDuration: !1,
		isTimeDefined: (t ?? n ?? r) === void 0 && (e.duration !== void 0 || e.bounce !== void 0)
	};
	if (i.isTimeDefined) {
		if (e.visualDuration) {
			let t = hr(e.bounce || 0), n = 2 * Math.PI / (e.visualDuration * 1.2) * gr(t, 2 * Math.PI / 1.2);
			i.stiffness = n * n, i.damping = 2 * t * Math.sqrt(i.stiffness);
		} else Object.assign(i, xr(i)), i.isResolvedFromDuration = !0;
		Sr(i.stiffness) && Sr(i.damping, !0) || (i.stiffness = nr, i.damping = rr);
	}
	return i;
}
function Tr(e = sr, t = or) {
	let n = typeof e == "object" ? e : {
		visualDuration: e,
		keyframes: [0, 1],
		bounce: t
	}, r = n.keyframes[0], i = n.keyframes[n.keyframes.length - 1], a = {
		done: !1,
		value: r
	}, { stiffness: o, damping: s, mass: c, duration: l, isResolvedFromDuration: u, isTimeDefined: d } = wr({ ...n }), f = (e) => u ? 0 : -/* @__PURE__ */ ct(e), p = s / (2 * Math.sqrt(o * c)), m = /* @__PURE__ */ ct(Math.sqrt(o / c)), h = p * m, g = {
		target: i,
		delta: i - r,
		velocity: f(n.velocity) || 0,
		restSpeed: 0,
		restDelta: 0
	}, _ = () => {
		let e = Math.abs(g.delta) < 5;
		g.restSpeed = n.restSpeed || (e ? cr : lr), g.restDelta = n.restDelta || (e ? ur : dr);
	};
	_();
	let v, y, b;
	if (p < 1) {
		let e = _r(m, p), t = {
			A: 0,
			sinC: 0,
			cosC: 0,
			t: -1,
			env: 0,
			sin: 0,
			cos: 0
		};
		b = () => {
			t.A = (g.velocity + h * g.delta) / e, t.sinC = h * t.A + g.delta * e, t.cosC = h * g.delta - t.A * e;
		};
		let n = (n) => {
			n !== t.t && (t.t = n, t.env = Math.exp(-h * n), t.sin = Math.sin(e * n), t.cos = Math.cos(e * n));
		};
		v = (e) => (n(e), g.target - t.env * (t.A * t.sin + g.delta * t.cos)), y = (e) => (n(e), t.env * (t.sinC * t.sin + t.cosC * t.cos));
	} else if (p === 1) {
		v = (e) => g.target - Math.exp(-m * e) * (g.delta + (g.velocity + m * g.delta) * e);
		let e = { C: 0 };
		b = () => {
			e.C = g.velocity + m * g.delta;
		}, y = (t) => Math.exp(-m * t) * (m * e.C * t - g.velocity);
	} else {
		let e = m * Math.sqrt(p * p - 1), t = h - e, n = h + e, r = e < 1 || d ? Infinity : 300 / e, i = (e, t) => Math.exp(t > r ? (h - e) * r - h * t : -e * t), a = {
			S: 0,
			F: 0
		};
		b = () => {
			let t = (g.velocity + h * g.delta) / e;
			a.S = (g.delta + t) / 2, a.F = (g.delta - t) / 2;
		}, v = (e) => g.target - a.S * i(t, e) - a.F * i(n, e), y = (e) => t * a.S * i(t, e) + n * a.F * i(n, e);
	}
	b();
	let x = u && l || null, S = {
		calculatedDuration: x,
		retarget: (e, t) => {
			g.target = e[e.length - 1], g.delta = g.target - e[0], g.velocity = f(t), n.restSpeed && n.restDelta || _(), S.calculatedDuration = x, a.done = !1, b();
		},
		velocity: (e) => /* @__PURE__ */ st(y(e)),
		next: (e) => {
			let t = v(e);
			if (u) a.done = e >= l;
			else {
				let n = /* @__PURE__ */ st(y(e));
				a.done = Math.abs(n) <= g.restSpeed && Math.abs(g.target - t) <= g.restDelta;
			}
			return a.value = a.done ? g.target : t, a;
		},
		toString: () => {
			let e = Math.min(er(S), $n), t = Qn((t) => S.next(e * t).value, e, 30);
			return e + "ms " + t;
		}
	};
	return S;
}
var Er = /* @__PURE__ */ Object.assign(Tr, { applyToOptions: (e) => {
	let t = tr(e, 100, Tr);
	return e.ease = t.ease, e.duration = /* @__PURE__ */ st(t.duration), e.type = "keyframes", e;
} });
// node_modules/motion-dom/dist/es/animation/generators/inertia.mjs
function Dr({ keyframes: e, velocity: t = 0, power: n = .8, timeConstant: r = 325, bounceDamping: i = 10, bounceStiffness: a = 500, modifyTarget: o, min: s, max: c, restDelta: l = .5, restSpeed: u }) {
	let d = e[0], f = {
		done: !1,
		value: d
	}, p = (e) => e < s || e > c, m = (e) => s === void 0 ? c : c === void 0 || Math.abs(s - e) < Math.abs(c - e) ? s : c, h = n * t, g = d + h, _ = o ? o(g) : g;
	_ !== g && (h = _ - d);
	let v = (e) => -h * Math.exp(-e / r), y = (e) => {
		let t = v(e);
		f.done = Math.abs(t) <= l, f.value = f.done ? _ : e ? _ + t : d;
	}, b, x, S = (e) => {
		p(f.value) && (b = e, x = Er({
			keyframes: [f.value, m(f.value)],
			velocity: -v(e) / r * 1e3,
			damping: i,
			stiffness: a,
			restDelta: l,
			restSpeed: u
		}));
	};
	return S(0), {
		calculatedDuration: null,
		next: (e) => {
			let t = !1;
			return !x && b === void 0 && (t = !0, y(e), S(e)), b !== void 0 && e >= b ? x.next(e - b) : (!t && y(e), f);
		}
	};
}
// node_modules/motion-dom/dist/es/utils/interpolate.mjs
function Or(e, t, n) {
	let r = [], i = Qe.mix || Wn, a = e.length - 1;
	for (let o = 0; o < a; o++) {
		let a = n?.(e[o], e[o + 1]) || i(e[o], e[o + 1]);
		t && (a = it(Array.isArray(t) ? t[o] || rt : t, a)), r.push(a);
	}
	return r;
}
function kr(e, t, { clamp: n = !0, ease: r, mixer: i } = {}) {
	let a = e.length;
	if (a === 1) return () => t[0];
	if (a === 2 && t[0] === t[1]) return () => t[1];
	let o = e[0] === e[1];
	e[0] > e[a - 1] && (e = [...e].reverse(), t = [...t].reverse());
	let s = Or(t, r, i), c = s.length, l = (n) => {
		if (o && n < e[0]) return t[0];
		let r = 0;
		if (c > 1) for (; r < e.length - 2 && !(n < e[r + 1]); r++);
		let i = /* @__PURE__ */ at(e[r], e[r + 1], n);
		return s[r](i);
	};
	return n ? (t) => l(Ze(e[0], e[a - 1], t)) : l;
}
// node_modules/motion-dom/dist/es/animation/keyframes/offsets/fill.mjs
function Ar(e, t) {
	let n = e[e.length - 1];
	for (let r = 1; r <= t; r++) {
		let i = /* @__PURE__ */ at(0, t, r);
		e.push(N(n, 1, i));
	}
}
// node_modules/motion-dom/dist/es/animation/keyframes/offsets/default.mjs
function jr(e) {
	let t = [0];
	return Ar(t, e.length - 1), t;
}
// node_modules/motion-dom/dist/es/animation/keyframes/offsets/time.mjs
function Mr(e, t) {
	return e.map((e) => e * t);
}
// node_modules/motion-dom/dist/es/animation/generators/keyframes.mjs
function Nr(e, t) {
	return e.map(() => t || Ct).splice(0, e.length - 1);
}
function Pr({ duration: e = 300, keyframes: t, times: n, ease: r = "easeInOut", mixer: i }) {
	let a = typeof t[0] == "number" ? void 0 : i, o = /* @__PURE__ */ wt(r) ? r.map(Ot) : Ot(r) || Ct, s = {
		done: !1,
		value: t[0]
	}, c = -1;
	if (!a) {
		for (let e = 1; e < t.length; e++) if (t[e] !== t[e - 1]) {
			if (c >= 0) {
				c = -2;
				break;
			}
			c = e - 1;
		}
	}
	if (c >= 0) {
		let r = n && n.length === t.length ? n : jr(t), i = r[c] * e, a = r[c + 1] * e, l = t[c], u = t[c + 1], d = Array.isArray(o) ? o[c] : o, f = (Qe.mix || Wn)(l, u), p = t.length - 2;
		return {
			calculatedDuration: e,
			next: (t) => (s.value = c && t < i ? f(0) : c < p && (t >= a || !e) ? typeof u == "number" ? u : f(1) : f(d(t >= a || !e ? 1 : t <= i ? 0 : (t - i) / (a - i))), s.done = t >= e, s)
		};
	}
	let l = kr(Mr(n && n.length === t.length ? n : jr(t), e), t, {
		ease: Array.isArray(o) ? o : Nr(t, o),
		mixer: a
	});
	return {
		calculatedDuration: e,
		next: (t) => (s.value = l(t), s.done = t >= e, s)
	};
}
// node_modules/motion-dom/dist/es/animation/generators/utils/velocity.mjs
var Fr = 5;
function Ir(e, t, n) {
	let r = Math.max(t - Fr, 0);
	return /* @__PURE__ */ lt(n - e(r), t - r);
}
function Lr(e, t, n = 0) {
	return t <= 0 ? n : e.velocity ? e.velocity(t) : Ir((t) => e.next(t).value, t, e.next(t).value);
}
// node_modules/motion-dom/dist/es/animation/keyframes/get-final.mjs
function Rr(e, { repeat: t, repeatType: n = "loop" }, r, i = 1) {
	let a, o, s = 0;
	for (let t = 0; t < e.length; t++) {
		let n = e[t];
		n !== null && (s++ || (a = n), o = n);
	}
	let c = i < 0 || t && n !== "loop" && t % 2 == 1 ? 0 : s - 1;
	return !c || r === void 0 ? c ? o : a : r;
}
// node_modules/motion-dom/dist/es/animation/utils/replace-transition-type.mjs
var zr = {
	decay: Dr,
	inertia: Dr,
	tween: Pr,
	keyframes: Pr,
	spring: Er
};
function Br(e) {
	typeof e.type == "string" && (e.type = zr[e.type]);
}
// node_modules/motion-dom/dist/es/animation/utils/resolve-start-time.mjs
var Vr = 40, Hr = (e, t) => t - e > Vr && !Qe.useManualTiming ? t : e;
// node_modules/motion-dom/dist/es/animation/utils/notify-inspector.mjs
function Ur(e, t) {
	return {
		kind: e,
		animation: t,
		timestamp: A.now(),
		frameTimestamp: kt.timestamp,
		frameIsProcessing: kt.isProcessing
	};
}
function Wr(e, t, n) {
	let r = globalThis.__MOTION_INSPECT__;
	if (r) try {
		r({
			...Ur("animation-start", e),
			options: n ? {
				...t,
				...n
			} : t
		});
	} catch {}
}
function Gr(e, t) {
	let n = globalThis.__MOTION_INSPECT__;
	if (n) try {
		n({
			...Ur("layout-animation-start", e),
			node: t
		});
	} catch {}
}
// node_modules/motion-dom/dist/es/animation/utils/WithPromise.mjs
var Kr = class {
	constructor() {
		this.isResolved = !1;
	}
	get finished() {
		return this._finished ||= this.isResolved ? Promise.resolve() : new Promise((e) => {
			this._resolve = e;
		}), this._finished;
	}
	updateFinished() {
		this._finished = this._resolve = void 0, this.isResolved = !1;
	}
	notifyFinished() {
		this.isResolved = !0, this._resolve?.();
	}
	then(e, t) {
		return this.finished.then(e, t);
	}
}, qr = (e) => e / 100, Jr = (e) => Math.round(e * 1e4) / 1e4, Yr = class extends Kr {
	constructor(e) {
		super(), this.state = "idle", this.startTime = null, this.isStopped = !1, this.currentTime = 0, this.holdTime = null, this.playbackSpeed = 1, this.delayState = {
			done: !1,
			value: void 0
		}, this.stop = () => {
			let { motionValue: e } = this.options, t = A.now();
			e && e.updatedAt !== t && this.tick(e.updatedAt = t), this.isStopped = !0, this.state !== "idle" && (this.teardown(), this.options.onStop?.());
		}, this.options = e, this.initAnimation(), this.play(), e.autoplay === !1 && this.pause(), Wr(this, this.options);
	}
	initAnimation() {
		let { options: e } = this;
		Br(e);
		let { type: t = Pr, repeat: n = 0, repeatDelay: r = 0, repeatType: i, velocity: a = 0 } = e, { keyframes: o } = e, s = t || Pr;
		this.mixKeyframes = void 0, s !== Pr && typeof o[0] != "number" && (this.mixKeyframes = it(qr, e.mixer?.(o[0], o[1]) || Wn(o[0], o[1])), o = [0, 100]);
		let c = s(o === e.keyframes ? e : {
			...e,
			keyframes: o
		});
		i === "mirror" && (this.mirroredGenerator = s({
			...e,
			keyframes: [...o].reverse(),
			velocity: -a
		})), c.calculatedDuration === null && (c.calculatedDuration = er(c));
		let { calculatedDuration: l } = c;
		this.calculatedDuration = l, this.resolvedDuration = l + r, this.totalDuration = this.resolvedDuration * (n + 1) - r, this.generator = c;
	}
	updateTime(e) {
		this.currentTime = this.holdTime ?? Math.round(e - this.startTime) * this.playbackSpeed;
	}
	tick(e, t = !1) {
		let { generator: n, totalDuration: r, calculatedDuration: i } = this;
		if (this.startTime === null) return n.next(0);
		let { delay: a = 0, keyframes: o, type: s, onUpdate: c, finalKeyframe: l } = this.options;
		this.startTime === this.pendingStartTime && (this.startTime = Hr(this.startTime, e)), this.pendingStartTime = void 0, this.speed > 0 ? this.startTime = Math.min(this.startTime, e) : this.speed < 0 && (this.startTime = Math.min(e - r / this.speed, this.startTime)), t ? this.currentTime = e : this.updateTime(e);
		let u = this.currentTime - a * (this.playbackSpeed >= 0 ? 1 : -1), d = this.playbackSpeed >= 0 ? u < 0 : u > r;
		this.currentTime = Math.max(u, 0), this.state === "finished" && this.holdTime === null && (this.currentTime = r);
		let f = this.generate(this.currentTime, d), { done: p } = f;
		d || (p = this.playbackSpeed >= 0 ? i < Infinity ? this.currentTime >= r : p : this.currentTime <= 0);
		let m = this.holdTime === null && (this.state === "finished" || this.state === "running" && p);
		return m && s !== Dr && (f.value = Rr(o, this.options, l, this.speed)), c && c(f.value), m && this.finish(), f;
	}
	at(e) {
		return this.holdTime ?? Jr((e - this.startTime) * this.playbackSpeed);
	}
	sampleAt(e, t) {
		let { options: n, totalDuration: r } = this, i = this.at(e) - (n.delay || 0);
		return i >= r && n.type !== Dr ? Rr(n.keyframes, n, t ? void 0 : n.finalKeyframe) : this.generate(Math.max(i, 0), i < 0).value;
	}
	generate(e, t) {
		let { generator: n, totalDuration: r, mixKeyframes: i, mirroredGenerator: a, resolvedDuration: o } = this, { keyframes: s, repeat: c, repeatType: l, repeatDelay: u } = this.options, d = e, f = n;
		if (c) {
			let t = Math.min(e, r) / o, n = Math.floor(t), i = t % 1;
			!i && t >= 1 && (i = 1), i === 1 && n--, n = Math.min(n, c + 1), n % 2 && (l === "reverse" ? (i = 1 - i, u && (i -= u / o)) : l === "mirror" && (f = a)), d = Ze(0, 1, i) * o;
		}
		let p;
		return t ? (this.delayState.value = s[0], p = this.delayState) : p = f.next(d), i && !t && (p.value = i(p.value)), p;
	}
	get duration() {
		return /* @__PURE__ */ ct(this.calculatedDuration);
	}
	get iterationDuration() {
		return this.duration + /* @__PURE__ */ ct(this.options.delay ?? 0);
	}
	get time() {
		return /* @__PURE__ */ ct(this.currentTime);
	}
	set time(e) {
		this.state === "finished" && this.updateFinished(), e = /* @__PURE__ */ st(e), this.currentTime = e, this.startTime === null || this.holdTime !== null || this.playbackSpeed === 0 ? this.holdTime = e : this.driver && (this.startTime = this.driver.now() - e / this.playbackSpeed), this.driver ? this.driver.start(!1) : (this.startTime = 0, this.state = "paused", this.holdTime = e, this.tick(e));
	}
	getGeneratorVelocity() {
		return Lr(this.generator, this.currentTime, this.options.velocity);
	}
	get speed() {
		return this.playbackSpeed;
	}
	set speed(e) {
		let t = this.playbackSpeed !== e;
		t && this.driver && this.updateTime(A.now()), this.playbackSpeed = e, t && this.driver && (this.time = /* @__PURE__ */ ct(this.currentTime));
	}
	play() {
		if (this.isStopped) return;
		let { driver: e = Zn, startTime: t } = this.options;
		this.driver ||= e((e) => this.tick(e)), this.options.onPlay?.();
		let n = this.driver.now();
		this.state === "finished" ? (this.updateFinished(), this.startTime = n) : this.holdTime === null ? this.startTime ||= t ?? (this.pendingStartTime = n) : this.startTime = n - this.holdTime / (this.playbackSpeed || 1), this.state === "finished" && this.speed < 0 && (this.startTime += this.calculatedDuration), this.holdTime = null, this.state = "running", this.driver.start();
	}
	pause() {
		this.state = "paused", this.updateTime(A.now()), this.holdTime = this.currentTime;
	}
	complete() {
		this.state !== "running" && this.play(), this.state = "finished", this.holdTime = null;
	}
	finish() {
		this.notifyFinished(), this.teardown(), this.state = "finished", this.options.onComplete?.();
	}
	cancel() {
		this.holdTime = null, this.startTime = 0, this.tick(0), this.teardown(), this.options.onCancel?.();
	}
	teardown() {
		this.state = "idle", this.driver?.stop(), this.driver = void 0, this.startTime = this.holdTime = null;
	}
	sample(e) {
		return this.startTime = 0, this.tick(e, !0);
	}
	attachTimeline(e) {
		return this.options.allowFlatten && (this.options.type = "keyframes", this.options.ease = "linear", this.initAnimation()), this.driver?.stop(), e.observe(this);
	}
}, Xr = /* @__PURE__ */ new Set([
	"brightness",
	"contrast",
	"saturate",
	"opacity"
]);
function Zr(e) {
	let [t, n] = e.slice(0, -1).split("(");
	if (t === "drop-shadow") return e;
	let [r] = n.match(Ht) || [];
	if (!r) return e;
	let i = n.replace(r, ""), a = +!!Xr.has(t);
	return r !== n && (a *= 100), t + "(" + a + i + ")";
}
var Qr = /\b([a-z-]*)\(.*?\)/gu, $r = {
	...Tn,
	getAnimatableNone: (e) => {
		let t = e.match(Qr);
		return t ? t.map(Zr).join(" ") : e;
	}
}, ei = {
	...Tn,
	getAnimatableNone: (e) => {
		let t = Tn.parse(e);
		return Tn.createTransformer(e)(t.map((e) => typeof e == "number" ? 0 : typeof e == "object" ? {
			...e,
			alpha: 1
		} : e));
	}
}, ti = {
	...zt,
	transform: Math.round
}, ni = {
	rotate: en,
	pathRotation: en,
	rotateX: en,
	rotateY: en,
	rotateZ: en,
	scale: Vt,
	scaleX: Vt,
	scaleY: Vt,
	scaleZ: Vt,
	skew: en,
	skewX: en,
	skewY: en,
	distance: j,
	translateX: j,
	translateY: j,
	translateZ: j,
	x: j,
	y: j,
	z: j,
	perspective: j,
	transformPerspective: j,
	opacity: Bt,
	originX: an,
	originY: an,
	originZ: j
}, ri = {
	borderWidth: j,
	borderTopWidth: j,
	borderRightWidth: j,
	borderBottomWidth: j,
	borderLeftWidth: j,
	borderRadius: j,
	borderTopLeftRadius: j,
	borderTopRightRadius: j,
	borderBottomRightRadius: j,
	borderBottomLeftRadius: j,
	width: j,
	maxWidth: j,
	height: j,
	maxHeight: j,
	top: j,
	right: j,
	bottom: j,
	left: j,
	inset: j,
	insetBlock: j,
	insetBlockStart: j,
	insetBlockEnd: j,
	insetInline: j,
	insetInlineStart: j,
	insetInlineEnd: j,
	padding: j,
	paddingTop: j,
	paddingRight: j,
	paddingBottom: j,
	paddingLeft: j,
	paddingBlock: j,
	paddingBlockStart: j,
	paddingBlockEnd: j,
	paddingInline: j,
	paddingInlineStart: j,
	paddingInlineEnd: j,
	margin: j,
	marginTop: j,
	marginRight: j,
	marginBottom: j,
	marginLeft: j,
	marginBlock: j,
	marginBlockStart: j,
	marginBlockEnd: j,
	marginInline: j,
	marginInlineStart: j,
	marginInlineEnd: j,
	fontSize: j,
	backgroundPositionX: j,
	backgroundPositionY: j,
	...ni,
	zIndex: ti,
	fillOpacity: Bt,
	strokeOpacity: Bt,
	numOctaves: ti
}, ii = {
	...ri,
	color: M,
	backgroundColor: M,
	outlineColor: M,
	fill: M,
	stroke: M,
	borderColor: M,
	borderTopColor: M,
	borderRightColor: M,
	borderBottomColor: M,
	borderLeftColor: M,
	filter: $r,
	WebkitFilter: $r,
	mask: ei,
	WebkitMask: ei
}, ai = (e) => ii[e], oi = /*@__PURE__*/ new Set([$r, ei]), si, ci, li;
function ui(e, t) {
	if (e === si && t === ci) return li;
	let n = ai(e);
	return oi.has(n) || (n = Tn), li = n.getAnimatableNone ? n.getAnimatableNone(t) : void 0, si = e, ci = t, li;
}
// node_modules/motion-dom/dist/es/animation/keyframes/utils/fill-wildcards.mjs
function di(e) {
	for (let t = 1; t < e.length; t++) e[t] ?? (e[t] = e[t - 1]);
}
// node_modules/motion-dom/dist/es/render/dom/parse-transform.mjs
var fi = (e) => e * 180 / Math.PI, pi = (e) => hi(fi(Math.atan2(e[1], e[0]))), mi = {
	x: 4,
	y: 5,
	translateX: 4,
	translateY: 5,
	scaleX: 0,
	scaleY: 3,
	scaleZ: () => 1,
	scale: (e) => (Math.abs(e[0]) + Math.abs(e[3])) / 2,
	rotate: pi,
	rotateZ: pi,
	skewX: (e) => fi(Math.atan(e[1])),
	skewY: (e) => fi(Math.atan(e[2])),
	skew: (e) => (Math.abs(e[1]) + Math.abs(e[2])) / 2
}, hi = (e) => (e %= 360, e < 0 && (e += 360), e), gi = pi, _i = (e) => Math.hypot(e[0], e[1]), vi = (e) => Math.hypot(e[4], e[5]), yi = {
	x: 12,
	y: 13,
	z: 14,
	translateX: 12,
	translateY: 13,
	translateZ: 14,
	scaleX: _i,
	scaleY: vi,
	scaleZ: (e) => Math.hypot(e[8], e[9], e[10]),
	scale: (e) => (_i(e) + vi(e)) / 2,
	rotateX: (e) => hi(fi(Math.atan2(e[6], e[5]))),
	rotateY: (e) => hi(fi(Math.atan2(-e[2], e[0]))),
	rotateZ: gi,
	rotate: gi,
	skewX: (e) => fi(Math.atan(e[4])),
	skewY: (e) => fi(Math.atan(e[1])),
	skew: (e) => (Math.abs(e[1]) + Math.abs(e[4])) / 2
};
function bi(e) {
	return +!!e.includes("scale");
}
function xi(e, t) {
	if (!e || e === "none") return bi(t);
	let n = e.match(/^matrix(3d)?\(([-\d.e\s,]+)\)$/u);
	if (!n) return bi(t);
	let r = (n[1] ? yi : mi)[t], i = n[2].split(",").map((e) => parseFloat(e));
	return typeof r == "function" ? r(i) : i[r];
}
var Si = (e, t) => {
	let { transform: n = "none" } = getComputedStyle(e);
	return xi(n, t);
}, Ci = [
	"transformPerspective",
	"x",
	"y",
	"z",
	"translateX",
	"translateY",
	"translateZ",
	"scale",
	"scaleX",
	"scaleY",
	"scaleZ",
	"rotate",
	"rotateX",
	"rotateY",
	"rotateZ",
	"skew",
	"skewX",
	"skewY"
], wi = /* @__PURE__ */ new Set([...Ci, "pathRotation"]), Ti = (e) => e === zt || e === j, Ei = /* @__PURE__ */ new Set([
	"x",
	"y",
	"z"
]), Di = /* @__PURE__ */ Ci.filter((e) => !Ei.has(e));
function Oi(e) {
	let t = [];
	return Di.forEach((n) => {
		let r = e.getValue(n);
		if (r !== void 0) {
			let e = r.get(), i = +!!n.startsWith("scale");
			if (e === i) return;
			t.push([n, e]), r.set(i);
		}
	}), t;
}
var ki = /* @__PURE__ */ new Set(["bottom", "right"]);
function Ai(e, t, n, r, i, a) {
	let o = parseFloat(e);
	if (!isNaN(o)) return o;
	let { min: s, max: c } = t()[n], l = c - s;
	return a === "border-box" ? l : l - parseFloat(r) - parseFloat(i);
}
var ji = ({ transform: e }) => xi(e, "x"), Mi = ({ transform: e }) => xi(e, "y"), Ni = {
	width: ({ width: e, paddingLeft: t = "0", paddingRight: n = "0", boxSizing: r }, i) => Ai(e, i, "x", t, n, r),
	height: ({ height: e, paddingTop: t = "0", paddingBottom: n = "0", boxSizing: r }, i) => Ai(e, i, "y", t, n, r),
	top: ({ top: e }) => parseFloat(e),
	left: ({ left: e }) => parseFloat(e),
	bottom: ({ top: e }, t) => {
		let { y: n } = t();
		return parseFloat(e) + (n.max - n.min);
	},
	right: ({ left: e }, t) => {
		let { x: n } = t();
		return parseFloat(e) + (n.max - n.min);
	},
	x: ji,
	y: Mi,
	translateX: ji,
	translateY: Mi
}, Pi = /* @__PURE__ */ new Set(), Fi = !1, Ii = !1, Li = !1;
function F() {
	if (Ii) {
		let e = [], t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Set();
		Pi.forEach((r) => {
			r.needsMeasurement && (e.push(r), t.add(r.element), ki.has(r.name) && n.add(r.element));
		});
		let r = /* @__PURE__ */ new Map();
		n.forEach((e) => {
			let t = Oi(e);
			t.length && (r.set(e, t), e.render());
		}), e.forEach((e) => e.measureInitialState()), t.forEach((e) => {
			e.render();
			let t = r.get(e);
			t && t.forEach(([t, n]) => {
				e.getValue(t)?.set(n);
			});
		}), e.forEach((e) => e.measureEndState()), e.forEach((e) => {
			e.suspendedScrollY !== void 0 && window.scrollTo(0, e.suspendedScrollY);
		});
	}
	Ii = !1, Fi = !1, Pi.forEach((e) => e.complete(Li)), Pi.clear();
}
function I() {
	Pi.forEach((e) => {
		e.readKeyframes(), e.needsMeasurement && (Ii = !0);
	});
}
function Ri() {
	Li = !0, I(), F(), Li = !1;
}
function zi(e, t, n) {
	if (typeof e == "string") {
		if ($e(e) || tt(e)) return parseFloat(e);
		if (!Tn.test(e) && Tn.test(n)) return ui(t, n);
	}
	return e ?? void 0;
}
var Bi = class {
	constructor(e, t, n, r, i, a = !1) {
		this.state = "pending", this.isAsync = !1, this.needsMeasurement = !1, this.unresolvedKeyframes = [...e], this.onComplete = t, this.name = n, this.motionValue = r, this.element = i, this.isAsync = a;
	}
	scheduleResolve() {
		this.state = "scheduled", this.isAsync ? (Pi.add(this), Fi || (Fi = !0, P.read(I), P.resolveKeyframes(F))) : (this.readKeyframes(), this.complete());
	}
	readKeyframes() {
		let { unresolvedKeyframes: e, name: t, element: n, motionValue: r } = this;
		if (e[0] === null) {
			let i = r?.get(), a = e[e.length - 1];
			if (i !== void 0) e[0] = i;
			else if (n && t) {
				let r = zi(n.readValue(t, a), t, a);
				r !== void 0 && (e[0] = r);
			}
			e[0] === void 0 && (e[0] = a), r && i === void 0 && r.set(e[0]);
		}
		di(e);
	}
	setFinalKeyframe() {}
	measureInitialState() {}
	renderEndStyles() {}
	measureEndState() {}
	complete(e = !1) {
		this.state = "complete", this.onComplete(this.unresolvedKeyframes, this.finalKeyframe, e), Pi.delete(this);
	}
	cancel() {
		this.state === "scheduled" && (Pi.delete(this), this.state = "pending");
	}
	resume() {
		this.state === "pending" && this.scheduleResolve();
	}
}, Vi = (e) => e.startsWith("--");
// node_modules/motion-dom/dist/es/render/dom/style-set.mjs
function Hi(e, t, n) {
	Vi(t) ? e.style.setProperty(t, n) : e.style[t] = n;
}
// node_modules/motion-dom/dist/es/utils/supports/flags.mjs
var Ui = {};
// node_modules/motion-dom/dist/es/utils/supports/memo.mjs
function Wi(e, t) {
	let n = /* @__PURE__ */ nt(e);
	return () => Ui[t] ?? n();
}
// node_modules/motion-dom/dist/es/utils/supports/scroll-timeline.mjs
var Gi = /* @__PURE__ */ Wi(() => window.ScrollTimeline !== void 0, "scrollTimeline"), Ki = /*@__PURE__*/ Wi(() => {
	try {
		document.createElement("div").animate({ opacity: 0 }, { easing: "linear(0, 1)" });
	} catch {
		return !1;
	}
	return !0;
}, "linearEasing"), qi = ([e, t, n, r]) => `cubic-bezier(${e}, ${t}, ${n}, ${r})`, Ji = {
	linear: "linear",
	ease: "ease",
	easeIn: "ease-in",
	easeOut: "ease-out",
	easeInOut: "ease-in-out",
	circIn: /*@__PURE__*/ qi([
		0,
		.65,
		.55,
		1
	]),
	circOut: /*@__PURE__*/ qi([
		.55,
		0,
		1,
		.45
	]),
	backIn: /*@__PURE__*/ qi([
		.31,
		.01,
		.66,
		-.59
	]),
	backOut: /*@__PURE__*/ qi([
		.33,
		1.53,
		.69,
		.99
	])
};
// node_modules/motion-dom/dist/es/animation/waapi/easing/map-easing.mjs
function Yi(e, t) {
	if (e) return typeof e == "function" ? Ki() ? Qn(e, t) : "ease-out" : /* @__PURE__ */ Tt(e) ? qi(e) : Array.isArray(e) ? e.map((e) => Yi(e, t) || Ji.easeOut) : Ji[e];
}
// node_modules/motion-dom/dist/es/animation/waapi/start-waapi-animation.mjs
function Xi(e, t, n, { delay: r = 0, duration: i = 300, repeat: a = 0, repeatType: o = "loop", ease: s = "easeOut", times: c } = {}, l = void 0) {
	let u = { [t]: n };
	c && (u.offset = c);
	let d = Yi(s, i);
	Array.isArray(d) && (u.easing = d);
	let f = {
		delay: r,
		duration: i,
		easing: Array.isArray(d) ? "linear" : d,
		fill: "both",
		iterations: a + 1,
		direction: o === "reverse" ? "alternate" : "normal"
	};
	return l && (f.pseudoElement = l), e.animate(u, f);
}
// node_modules/motion-dom/dist/es/animation/generators/utils/is-generator.mjs
function Zi(e) {
	return typeof e == "function" && "applyToOptions" in e;
}
// node_modules/motion-dom/dist/es/animation/waapi/utils/apply-generator.mjs
function Qi({ type: e, ...t }) {
	return Zi(e) && Ki() ? e.applyToOptions(t) : (t.duration ??= 300, t.ease ??= "easeOut", t);
}
// node_modules/motion-dom/dist/es/animation/NativeAnimation.mjs
var $i = class extends Kr {
	constructor(e) {
		if (super(), this.finishedTime = null, this.isStopped = !1, this.manualStartTime = null, !e) return;
		let { element: t, name: n, keyframes: r, pseudoElement: i, allowFlatten: a = !1, finalKeyframe: o, onComplete: s } = e;
		this.isPseudoElement = !!i, this.allowFlatten = a, this.options = e;
		let c = Qi(e);
		this.animation = Xi(t, n, r, c, i), c.autoplay === !1 && this.animation.pause(), this.animation.onfinish = this.onFinish = () => {
			if (this.animation.onfinish = null, this.finishedTime = this.time, !i) {
				let e = Rr(r, this.options, o, this.speed);
				this.updateMotionValue?.(e), Hi(t, n, e), this.animation.cancel();
			}
			s?.(), this.notifyFinished();
		}, Wr(this, e, c);
	}
	play() {
		this.isStopped || (this.manualStartTime = null, this.animation.onfinish = this.onFinish, this.animation.play(), this.state === "finished" && this.updateFinished());
	}
	pause() {
		this.animation.pause();
	}
	complete() {
		this.isStopped || (this.animation.onfinish = this.onFinish), this.animation.finish?.();
	}
	cancel() {
		this.animation.onfinish = null;
		try {
			this.animation.cancel();
		} catch {}
	}
	stop() {
		this.isStopped || (this.isStopped = !0, this.state !== "idle" && this.finishedTime === null && (this.updateMotionValue ? this.updateMotionValue() : this.commitStyles(), this.isPseudoElement || this.cancel()));
	}
	commitStyles() {
		let e = this.options?.element;
		!this.isPseudoElement && e?.isConnected && this.animation.commitStyles?.();
	}
	get duration() {
		let e = this.animation.effect?.getComputedTiming?.().duration || 0;
		return /* @__PURE__ */ ct(Number(e));
	}
	get iterationDuration() {
		let { delay: e = 0 } = this.options || {};
		return this.duration + /* @__PURE__ */ ct(e);
	}
	get time() {
		return /* @__PURE__ */ ct(Number(this.animation.currentTime) || 0);
	}
	set time(e) {
		let t = this.finishedTime !== null;
		this.manualStartTime = null, this.finishedTime = null, this.animation.currentTime = /* @__PURE__ */ st(e), t && (this.animation.pause(), this.updateFinished());
	}
	get speed() {
		return this.animation.playbackRate;
	}
	set speed(e) {
		e < 0 && (this.finishedTime = null), this.animation.playbackRate = e;
	}
	get state() {
		return this.finishedTime === null ? this.animation.playState : "finished";
	}
	get startTime() {
		return this.manualStartTime ?? Number(this.animation.startTime);
	}
	set startTime(e) {
		this.manualStartTime = this.animation.startTime = e;
	}
	attachTimeline({ timeline: e, onAttach: t, observe: n }) {
		return this.allowFlatten && this.animation.effect?.updateTiming({ easing: "linear" }), this.animation.onfinish = this.onFinish = null, e && Gi() ? (this.animation.timeline = e, t?.(this.animation), rt) : n(this);
	}
}, ea = {
	anticipate: _t,
	backInOut: gt,
	circInOut: bt
};
function ta(e) {
	return e in ea;
}
function na(e) {
	typeof e.ease == "string" && ta(e.ease) && (e.ease = ea[e.ease]);
}
var ra = class extends $i {
	constructor(e) {
		na(e), Br(e), super(e), e.startTime !== void 0 && e.autoplay !== !1 && (this.startTime = e.startTime), this.options = e;
	}
	elapsed() {
		return this.state === "running" ? (A.now() - this.startTime) * this.speed : this.time * 1e3;
	}
	sample(e) {
		if (!this.sampler) {
			let { motionValue: e, onUpdate: t, onComplete: n, onPlay: r, onStop: i, element: a, ...o } = this.options;
			this.sampler = new Yr({
				...o,
				autoplay: !1
			}), this.sampler.stop();
		}
		return this.sampler.sample(Math.max(0, e)).value;
	}
	liveValue() {
		let { state: e } = this;
		if (e === "running" || e === "paused") return this.sample(this.elapsed());
	}
	updateMotionValue(e) {
		let { motionValue: t, element: n, name: r } = this.options;
		if (!t) return;
		if (e !== void 0) {
			t.set(e);
			return;
		}
		let { speed: i } = this, a = this.elapsed(), o = this.state === "running" && i ? Ze(0, 10, a) : 0, s = this.sample(a);
		n && r && Hi(n, r, s), t.setWithVelocity(this.sample(a - o * Math.sign(i)), s, o / Math.abs(i || 1));
	}
}, ia = (e, t) => t !== "zIndex" && !!(typeof e == "number" || Array.isArray(e) || typeof e == "string" && (Tn.test(e) || e === "0") && !e.startsWith("url("));
// node_modules/motion-dom/dist/es/animation/utils/can-animate.mjs
function aa(e) {
	let t = e[0];
	if (e.length === 1) return !0;
	for (let n = 0; n < e.length; n++) if (e[n] !== t) return !0;
}
function oa(e, t, n, r) {
	let i = e[0];
	if (i === null) return !1;
	if (t === "display" || t === "visibility") return !0;
	let a = e[e.length - 1], o = ia(i, t), s = ia(a, t);
	return !o || !s ? !1 : aa(e) || (n === "spring" || Zi(n)) && r;
}
// node_modules/motion-dom/dist/es/animation/utils/make-animation-instant.mjs
function sa(e) {
	e.duration = 0, e.type = "keyframes";
}
// node_modules/motion-dom/dist/es/animation/waapi/utils/accelerated-values.mjs
var ca = /* @__PURE__ */ new Set([
	"opacity",
	"clipPath",
	"filter",
	"transform"
]), la = /^(?:oklch|oklab|lab|lch|color|color-mix|light-dark)\(/;
function ua(e) {
	for (let t = 0; t < e.length; t++) if (typeof e[t] == "string" && la.test(e[t])) return !0;
	return !1;
}
// node_modules/motion-dom/dist/es/animation/waapi/utils/needs-mixer.mjs
var da = ({ mixer: e, keyframes: t }) => e && typeof t[0] != "number" && t.some((n, r) => r && e(t[r - 1], n)), fa = /* @__PURE__ */ new Set([
	"color",
	"backgroundColor",
	"outlineColor",
	"fill",
	"stroke",
	"borderColor",
	"borderTopColor",
	"borderRightColor",
	"borderBottomColor",
	"borderLeftColor"
]), pa = () => !Qe.useManualTiming && Object.hasOwnProperty.call(Element.prototype, "animate");
function ma(e) {
	let { motionValue: t, name: n, repeatDelay: r, repeatType: i, damping: a, type: o, keyframes: s } = e;
	if (!n || !(ca.has(n) || fa.has(n))) return !1;
	let c = t?.owner?.current;
	if (!(c instanceof HTMLElement) && !(c instanceof SVGElement)) return !1;
	let { onUpdate: l, transformTemplate: u } = t.owner.getProps();
	return pa() && (ca.has(n) || fa.has(n) && ua(s)) && (n !== "transform" || !u) && !l && !r && i !== "mirror" && a !== 0 && o !== "inertia" && !da(e);
}
// node_modules/motion-dom/dist/es/value/types/utils/get-as-type.mjs
var ha = (e, t) => t && typeof e == "number" ? t.transform(e) : e, ga = {
	x: "translateX",
	y: "translateY",
	z: "translateZ",
	transformPerspective: "perspective"
}, _a = Ci.length, va = {}, ya = (e, t, n = ha(t, ni[e])) => (va[e] || (va[e] = (ga[e] || e) + "(")) + n + ")", ba = (e, t) => (typeof t == "number" ? t : parseFloat(t)) === +!!e.startsWith("scale");
function xa(e, t, n) {
	let r = "";
	for (let i = 0; i < _a; i++) {
		let a = Ci[i], o = e[a];
		if (o === void 0) continue;
		let s = n && (t[a] = ha(o, ri[a]));
		ba(a, o) || (r += ya(a, o, s || void 0) + " ");
	}
	let i = e.pathRotation;
	return i && (r += ya("rotate", i)), r = r.trim(), n ? n(t, r) : r || "none";
}
// node_modules/motion-dom/dist/es/animation/waapi/transforms/groups.mjs
var Sa = /* @__PURE__ */ new WeakMap(), Ca = 200, wa = .001, Ta = .1, Ea = .001, Da = 100, Oa = 100, ka = /* @__PURE__ */ new Set([
	"linear",
	"easeIn",
	"easeOut",
	"easeInOut"
]), Aa = (e) => ka.has(e), ja = /* @__PURE__ */ new WeakMap(), Ma = (e, t) => {
	let n = ja.get(e);
	return n?.[0] !== t && (n = [t, "linear(" + jr(Array(t + 1)).map((t) => Jr(e(t)) + " " + Jr(t * 100) + "%") + ")"], ja.set(e, n)), n[1];
}, Na = (e, t) => Math.min(Ca, Math.max(2, Math.ceil((t - e) / 10))), Pa = (e, t) => Math.abs(e - t) <= wa, Fa = (e, t) => e - t, Ia = (e, t, n) => jr(Array(n + 1)).map((n) => N(e, t, n)), La = (e) => e.motionValue.owner, Ra = (e) => Sa.get(e), za = ({ state: e }) => e === "idle" || e === "finished", Ba = (e, t) => e.latestValues ? e.latestValues[t] : e.getValue(t)?.get(), Va = ({ name: e, motionValue: t }) => e && Ci.includes(e) && t?.owner?.current instanceof HTMLElement && pa() && Ki();
function Ha(e) {
	let t = La(e), { onUpdate: n, transformTemplate: r } = t.getProps();
	return !e.isHandoff && !n && !e.hasOnUpdate && !r && e.type !== "inertia" && (Ba(t, "transform") || "none") === "none" && !Ba(t, "pathRotation") && !t.projection?.isProjecting() && !da(e);
}
var Ua = class {
	constructor(e, t, n, r) {
		this.element = e, this.update = t, this.makeDriver = n, this.animation = r;
	}
	get js() {
		return this.driver ||= this.makeDriver(this.update);
	}
	now() {
		return this.driver || this.makeDriver !== Zn ? this.js.now() : kt.isProcessing ? kt.timestamp : A.now();
	}
	start(e = !0) {
		let t = Ra(this.element);
		!t || t.isJS ? this.js.start(e) : t.schedule(!1, !e);
	}
	stopJS() {
		this.driver?.stop();
	}
	stop() {
		this.stopJS();
		let e = Ra(this.element);
		e && !e.isFinishing && e.release(this.animation);
	}
}, Wa, Ga = class extends Yr {
	constructor(e) {
		let t = La(e).current, { driver: n = Zn } = e, r, i = Ha(e);
		e.driver = (e) => new Ua(t, e, n, r), super(e), r = this;
		let a = this.driver;
		a && (a.animation = this), this.canAccelerate = i;
		let { stop: o } = this;
		this.stop = () => {
			this.isAccelerated() && this.sync(), o();
		};
	}
	offsets() {
		let { keyframes: e, times: t } = this.options;
		return t || (this.offsetsOf !== e && (this.offsetsOf = e, this.cachedOffsets = jr(e)), this.cachedOffsets);
	}
	get group() {
		return Ra(La(this.options).current);
	}
	get js() {
		return this.driver?.js;
	}
	stopJS() {
		this.driver?.stopJS();
	}
	get name() {
		return this.options.name;
	}
	timing() {
		let { startTime: e, speed: t, totalDuration: n } = this, { delay: r = 0, repeatType: i } = this.options;
		return this.holdTime === null ? n === Infinity ? [e + r / t, this.resolvedDuration * (i === "loop" ? 1 : 2) / t || 1] : [e + (r + n) / t, 0] : [Infinity, 0];
	}
	isAccelerated() {
		let { group: e, state: t } = this;
		return e?.tracks.has(this) && !e.isJS && this.canAccelerate && (t === "running" || t === "paused");
	}
	liveValue() {
		return this.isAccelerated() ? this.sampleAt(A.now()) : void 0;
	}
	tween() {
		let { keyframes: e, type: t, repeat: n, delay: r = 0 } = this.options, i = -1;
		if (n || t !== Pr || this.holdTime !== null) return;
		for (let t = 1; t < e.length; t++) if (e[t] !== e[t - 1]) {
			if (i >= 0) return;
			i = t - 1;
		}
		let { ease: a } = this.options;
		/* @__PURE__ */ wt(a) && (a = a[i]);
		let o = this.offsets(), s = (e) => this.startTime + (r + o[e] * this.totalDuration) / this.speed;
		if (i >= 0) {
			let e = /* @__PURE__ */ Tt(a) ? qi(a) : Aa(a) ? Ji[a] : Ot(a);
			return [
				s(i),
				s(i + 1),
				typeof e == "string" || Pa(e(0), 0) && Pa(e(1), 1) ? e : void 0
			];
		}
	}
	boundaries(e, t) {
		let { startTime: n, speed: r, resolvedDuration: i, options: a } = this, { delay: o = 0, repeat: s = 0, repeatDelay: c = 0, repeatType: l, type: u } = a, d = (u || Pr) === Pr ? this.offsets() : [0, 1], f = n + o / r, p = [];
		if (this.holdTime !== null || !(i > 0)) return p;
		for (let n = Math.max(0, Math.floor((e - f) * r / i)); n <= s; n++) {
			let a = f + n * i / r;
			if (a > t) break;
			for (let o of d) {
				let s = a + (n % 2 && l && l !== "loop" ? 1 - o : o) * (i - c) / r;
				s > e && s < t && p.push(s);
			}
		}
		return p;
	}
	numberAt(e) {
		return parseFloat(this.sampleAt(e, !0));
	}
	sync() {
		let e = A.now(), t = this.sampleAt(e, !0);
		this.options.motionValue.setWithVelocity(this.holdTime === null ? this.sampleAt(e - 10, !0) : t, t, 10);
	}
	play() {
		this.isStopped || ((this.group || Ja(La(this.options))).tracks.add(this), super.play());
	}
	pause() {
		super.pause(), this.isAccelerated() && this.group.schedule(!1);
	}
	complete() {
		super.complete();
		let { group: e } = this;
		e && !e.isJS && this.tick(A.now());
	}
	get time() {
		return this.isAccelerated() ? /* @__PURE__ */ ct(Ze(0, this.totalDuration, this.at(A.now()) - (this.options.delay || 0))) : super.time;
	}
	set time(e) {
		(Wa ??= Object.getOwnPropertyDescriptor(Yr.prototype, "time").set).call(this, e);
	}
	attachTimeline(e) {
		return this.canAccelerate = !1, this.group?.demote(!0), super.attachTimeline(e);
	}
}, Ka, qa = (e) => {
	Ka || queueMicrotask(() => {
		let e = Ka;
		Ka = void 0, e.forEach((e) => e());
	}), (Ka ||= []).push(e);
};
function Ja(e) {
	let t = e.current, n = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Map(), i = {}, a = [], o = /* @__PURE__ */ new Map(), s = [], c = !1, l = !1, u = !1, d = !1, f = -Infinity, p, m = Infinity, h, g = (e) => {
		for (let t of n) if (t.name === e) return !0;
	}, _ = (t, n) => {
		let o = {};
		for (let s of t === void 0 ? Ci : a) {
			let a = r.get(s), c = t === void 0 ? Ba(e, s) : a ? a.sampleAt(n > t && !a.timing()[1] ? n : t) : i[s];
			c !== void 0 && (o[s] = c);
		}
		return o;
	}, v = (e, t) => {
		let n = "";
		for (let r in e) {
			let i = e[r];
			t && ba(r, i) || (n += ya(r, i) + " ");
		}
		return (t ? n.trim() : n) || "none";
	}, y = (e, t) => v(_(e, t)), b = (e = _()) => {
		t.style.transform = v(e, !0);
	}, x = (e) => {
		e.onfinish = e.oncancel = null, e.cancel();
	}, S = (e = !0) => {
		clearTimeout(p), m = Infinity, h = void 0, e && b(), s.forEach(({ animation: e }) => x(e)), s = [];
	}, C = (e, n) => new Animation(new KeyframeEffect(t, e, n)), w = (e, t, n = Infinity) => {
		let r = {
			animation: e,
			offset: t,
			end: n
		};
		e.startTime = A.now() + t, n < Infinity && (e.onfinish = () => {
			r.isDone = !0, s.some((e) => e.end === Infinity) && (x(e), s = s.filter((e) => e !== r)), E.schedule(!1);
		}), e.oncancel = () => s.includes(r) && E.demote(), s.push(r);
	}, ee = (e, t, n) => {
		let r = (t, n) => Math.abs(e(n) - e(t)), i = r(t, n);
		for (; n - t > .01;) {
			let e = (t + n) / 2;
			r(t, e) > r(e, n) ? n = e : t = e;
		}
		return r(t, n) > i / 2 ? [t, n] : [];
	}, T = (e, t, n, r) => {
		let i = Na(t, n);
		if (r.length * 4 > i) return;
		let a;
		for (let r of e) {
			let e = r.numberAt(t), i = (r.numberAt((t + n) / 2) - e) / (r.numberAt(n) - e);
			if (i === i) {
				if (a === void 0) a = i;
				else if (!Pa(i, a)) return;
			}
		}
		let o = Ia(t, n, i).concat(r).sort(Fa), s = (e) => /* @__PURE__ */ at(t, n, e), c, l;
		for (let n of e) {
			let e = n.numberAt(t), r = o.map((t) => n.numberAt(t) - e), i = r[r.length - 1], a = r.some((e) => Math.abs(e) * wa > Math.abs(i)) ? 0 : i, s = r.map((e) => a ? e / a : e);
			if (a && !c) c = s, l = (t) => (n.numberAt(t) - e) / a;
			else if (s.some((e, t) => !Pa(e, a && c[t]))) return;
		}
		if (!c || c.every((e, t) => Pa(e, s(o[t])))) return "linear";
		let u = [], d = (e, t = l(e)) => u.push(Jr(t) + " " + Jr(s(e) * 100) + "%");
		return c.forEach((e, t) => {
			t && Math.abs(e - c[t - 1]) > .2 && ee(l, o[t - 1], o[t]).forEach((e) => d(e)), d(o[t], e);
		}), "linear(" + u + ")";
	}, te = (e, t, n, r) => {
		let i = [t], a = [], o = n, s = t;
		for (let r of e) {
			let e = r.tween();
			if (e?.[2] !== "linear") {
				let [i, c] = r.timing(), [l, u] = e || [t, c ? n : i];
				o = Math.min(o, l), s = Math.max(s, u), a.push(r);
			}
		}
		o = Math.max(t, o), s = Math.min(n, s);
		let c = (e, t) => a.every((n) => !(Math.abs(n.numberAt((e + t) / 2) - (n.numberAt(e) + n.numberAt(t)) / 2) > (n.name.startsWith("scale") ? Ea : Ta))), l = (t, n, r) => {
			if (n - t < 1 || c(t, n)) i.push(n);
			else if (r < 4) l(t, (t + n) / 2, r + 1), l((t + n) / 2, n, r + 1);
			else {
				for (let r of e) i.push(...ee((e) => r.numberAt(e), t, n));
				i.push(n);
			}
		}, u = s > o ? Ia(o, s, Math.ceil((s - o) / 100)) : [];
		u.push(n);
		for (let e of r) u.push(e, Math.min(e + .01, n));
		let d = t;
		for (let e of u.sort(Fa)) e > d && l(d, e, 0), d = e;
		return i.sort(Fa);
	}, ne = (e) => {
		let t;
		for (let n of e) {
			let e = n.tween();
			if (!e || t && (Math.abs(e[0] - t[0]) > 1 || Math.abs(e[1] - t[1]) > 1)) return;
			t = [
				e[0],
				e[1],
				!t || e[2] === t[2] ? e[2] : void 0
			];
		}
		return t;
	}, re = (e, t, n, r, i = { fill: "both" }, a) => {
		let o = r ? [] : e.flatMap((e) => e.boundaries(t, n)), s = r || T(e, t, n, o), c = s ? [t, n] : te(e, t, n, o), l = c.map((e) => y(e, a)), u = { transform: l };
		return s || (u.offset = c.map((e) => /* @__PURE__ */ at(t, n, e))), l.every((e) => e === l[0]) && (b(_(t, a)), u = null), C(u, {
			...i,
			duration: n - t,
			easing: s || "linear"
		});
	}, ie = (e) => {
		let t = A.now() + e;
		t < m && (clearTimeout(p), m = t, p = setTimeout(() => {
			m = Infinity, E.schedule(!1);
		}, e));
	}, ae = (t) => {
		let c = t, l = 0, u = 0, d = [], f = [], p = /* @__PURE__ */ new Set();
		r.clear(), o = /* @__PURE__ */ new Map();
		for (let e of n) {
			r.set(e.name, e);
			let [n, i] = e.timing(), a = n === Infinity;
			if (o.set(e, [
				e.at(t),
				e.speed,
				a
			]), !a) {
				if (e.speed < 0) return;
				if (i) {
					if (l) {
						let e = (n - u) / i;
						if (Math.abs(i - l) > 1 || Math.abs(e - Math.round(e)) * l > 1) return;
					} else l = i, u = n;
					f.push(e);
				} else p.add(n);
				d.push(e), c = Math.max(c, n);
			}
		}
		i = {}, a = Ci.filter((t) => {
			if (r.has(t)) return !0;
			let n = i[t] = Ba(e, t);
			return n !== void 0 && !ba(t, n);
		}), S(!1);
		let m = !l && ne(d);
		try {
			if (c > t) {
				let e;
				if (m && m[1] > t) {
					let [n, r, i] = m;
					if (n - t > Oa) return d.forEach((e) => e.sync()), ie(h = n - t - Oa), !0;
					e = typeof i == "string" ? i : i ? Ma(i, Na(n, r)) : T(d, n, r, []), e && w(re(d, n, r, e, {
						fill: "both",
						endDelay: c - r
					}), n - t, c - n);
				}
				e || w(re(d, t, c), 0, c - t), p.forEach((e) => e < c - 1 && w(C(null, { duration: e - t }), 0, e - t));
			}
			if (l) {
				let e = u + Math.floor((c - u) / l) * l;
				w(re(f, e, e + l, void 0, {
					iterations: Infinity,
					iterationStart: (c - e) / l,
					fill: "forwards"
				}, c), c - t);
			}
		} catch {
			return;
		}
		return s.length || S(), !0;
	}, oe = (e, t) => {
		let r, i = 0;
		for (let t of n) {
			let n = o.get(t);
			if (!n) return !1;
			let [a, c, l] = n, u = t.at(e), d = t.timing()[0] === Infinity;
			if (l) {
				if (d && (u === a || !s.length)) continue;
				return !1;
			}
			let f = (u - a) / c, p = d ? 0 : t.speed / c;
			if (r === void 0) r = f, i = p;
			else if (Math.abs(f - r) > 1 || p !== i) return !1;
		}
		if (r === void 0) return !0;
		if (!s.length) {
			if (h === void 0 || t && i) return !1;
			if (i) {
				let e = (h - r) / i;
				if (e < 1) return !1;
				ie(e);
			}
			return !0;
		}
		for (let { offset: e, end: n, isDone: i } of s) {
			let a = r - e;
			if (n < Infinity && (i ? a < n - 1 : a < 0 && (t || e <= 0) || a >= n)) return !1;
		}
		for (let { animation: t, offset: n, isDone: a } of s) {
			if (a) continue;
			let o = r - n;
			i && t.updatePlaybackRate && t.playState === "running" && Math.abs(Number(t.currentTime) - o) < 20 ? t.playbackRate !== i && t.updatePlaybackRate(i) : i ? (t.playbackRate !== i && (t.playbackRate = i), t.startTime = e - o / i) : (t.startTime = null, t.currentTime = o);
		}
		return !0;
	}, se = () => !n.size && (u = !0, Ra(t) === E && Sa.delete(t), E.isJS || S(), !0), ce = () => {
		let t = A.now();
		if (E.isJS || (E.isFinishing = !0, n.forEach((n) => {
			let [r, a] = n.timing();
			n.state === "running" && n.speed > 0 && !a && r <= t + 1 && (n.complete(), i[n.name] = Ba(e, n.name), o.has(n) || (c = !0));
		}), E.isFinishing = !1), l = !1, u || (n.forEach((e) => za(e) && n.delete(e)), se())) return;
		for (let e of n) if (!e.canAccelerate) return E.demote(!0);
		E.isJS && (E.isJS = !1, c = !0, n.forEach((e) => e.stopJS()));
		let r = c, a = d;
		if (c = d = !1, r || !oe(t, a)) {
			if (a) {
				if (t - f < Da) return E.demote();
				f = t;
			}
			if (!ae(t)) return E.demote();
		} else if (h !== void 0 && !a) return;
		n.forEach((e) => e.timing()[0] === Infinity && e.sync());
	}, E = {
		tracks: n,
		isJS: !1,
		isFinishing: !1,
		schedule(e, t) {
			u || (c ||= e, d ||= !!t, l || (l = !0, kt.isProcessing ? P.render(ce, !1, !0) : qa(ce)));
		},
		release(e) {
			za(e) && n.delete(e), se() || E.schedule(!0);
		},
		check() {
			if (!E.isJS) {
				for (let t in i) if (Ba(e, t) !== i[t] && !g(t)) return E.schedule(!0, !0);
			}
		},
		demote(e) {
			if (!(E.isJS || u)) return n.forEach((t) => {
				t.isAccelerated() && t.sync(), e || (t.canAccelerate = !1);
			}), E.isJS = !0, o = /* @__PURE__ */ new Map(), S(), n.forEach((e) => e.state === "running" && e.js?.start()), !0;
		}
	};
	return Sa.set(t, E), E;
}
// node_modules/motion-dom/dist/es/animation/AsyncMotionValueAnimation.mjs
var Ya = class extends Kr {
	constructor(e) {
		super(), this.stop = () => {
			this._animation && (this._animation.stop(), this.stopTimeline?.()), this.keyframeResolver?.cancel();
		}, this.createdAt = A.now();
		let { keyframes: t, name: n, motionValue: r, element: i } = e, a = e;
		a.autoplay ??= !0, a.delay ??= 0, a.type ??= "keyframes", a.repeat ??= 0, a.repeatDelay ??= 0, a.repeatType ??= "loop";
		let o = i?.KeyframeResolver || Bi;
		this.keyframeResolver = new o(t, (e, t, n) => this.onKeyframesResolved(e, t, a, !n), n, r, i), this.keyframeResolver?.scheduleResolve();
	}
	onKeyframesResolved(e, t, n, r) {
		this.keyframeResolver = void 0;
		let { name: i, type: a, velocity: o, delay: s, isHandoff: c, onUpdate: l } = n;
		this.resolvedAt = A.now();
		let u = oa(e, i, a, o);
		u || ((Qe.instantAnimations || !s) && l?.(Rr(e, n, t)), e[0] = e[e.length - 1], sa(n), n.repeat = 0);
		let { onComplete: d } = n;
		n.finalKeyframe = t, n.keyframes = e, n.onComplete = () => {
			d?.(), this.notifyFinished();
		};
		let f = u && !c && ma(n), p = !f && Va(n);
		r && (f || p || this.resolvedAt !== this.createdAt) && (n.startTime ??= Hr(this.createdAt, this.resolvedAt));
		let m;
		if (f) {
			n.element = n.motionValue?.owner?.current;
			try {
				m = new ra(n);
			} catch {
				m = new Yr(n);
			}
		} else m = p ? new Ga(n) : new Yr(n);
		this.pendingTimeline &&= (this.stopTimeline = m.attachTimeline(this.pendingTimeline), void 0), this._animation = m;
	}
	get finished() {
		return this._animation ? this._animation.finished : super.finished;
	}
	then(e, t) {
		return this.finished.finally(e).then(() => {});
	}
	liveValue() {
		return this._animation?.liveValue?.();
	}
	get animation() {
		return this._animation || (this.keyframeResolver?.resume(), Ri()), this._animation;
	}
	get duration() {
		return this.animation.duration;
	}
	get iterationDuration() {
		return this.animation.iterationDuration;
	}
	get time() {
		return this.animation.time;
	}
	set time(e) {
		this.animation.time = e;
	}
	get speed() {
		return this.animation.speed;
	}
	get state() {
		return this.animation.state;
	}
	set speed(e) {
		this.animation.speed = e;
	}
	get startTime() {
		return this.animation.startTime;
	}
	attachTimeline(e) {
		return this._animation ? this.stopTimeline = this.animation.attachTimeline(e) : this.pendingTimeline = e, () => this.stop();
	}
	play() {
		this.animation.play();
	}
	pause() {
		this.animation.pause();
	}
	complete() {
		this.animation.complete();
	}
	cancel() {
		this._animation?.cancel(), this.keyframeResolver?.cancel();
	}
};
// node_modules/motion-dom/dist/es/animation/utils/calc-child-stagger.mjs
function Xa(e, t, n, r = 0, i = 1) {
	let a = Array.from(e).sort((e, t) => e.sortNodePosition(t)).indexOf(t), o = e.size, s = (o - 1) * r;
	return typeof n == "function" ? n(a, o) : i === 1 ? a * r : s - a * r;
}
// node_modules/motion-dom/dist/es/value/index.mjs
var Za = 30, Qa = (e) => !isNaN(parseFloat(e)), $a = { current: void 0 }, eo = class {
	constructor(e, t = {}) {
		this.canTrackVelocity = null, this.events = {}, this.updateAndNotify = (e) => {
			let t = A.now();
			if (this.updatedAt !== t && this.setPrevFrameValue(), this.prev = this.current, this.setCurrent(e), this.current !== this.prev && (this.dirty(), this.dependents)) for (let e of this.dependents) e.dirty();
		}, this.hasAnimated = !1, this.setCurrent(e), this.owner = t.owner;
	}
	setCurrent(e) {
		this.current = e, this.updatedAt = A.now(), this.canTrackVelocity === null && e !== void 0 && (this.canTrackVelocity = Qa(this.current));
	}
	setPrevFrameValue(e = this.current) {
		this.prevFrameValue = e, this.prevUpdatedAt = this.updatedAt;
	}
	onChange(e) {
		return this.on("change", e);
	}
	on(e, t) {
		var n;
		return e === "change" ? this.onChangeSubscribe(t) : ((n = this.events)[e] || (n[e] = new ot())).add(t);
	}
	onChangeSubscribe(e) {
		let { events: t } = this;
		return !t.change && !this.changeSubscriber ? this.changeSubscriber = e : (t.change || (t.change = new ot(), t.change.add(this.changeSubscriber), this.changeSubscriber = void 0), t.change.add(e)), () => {
			this.changeSubscriber === e ? this.changeSubscriber = void 0 : t.change?.remove(e), this.stopIfUnobserved();
		};
	}
	stopIfUnobserved() {
		P.read(() => {
			!this.changeSubscriber && !this.events.change?.getSize() && this.stop();
		});
	}
	clearListeners() {
		this.changeSubscriber = void 0;
		for (let e in this.events) this.events[e].clear();
	}
	attach(e, t) {
		this.passiveEffect = e, this.stopPassiveEffect = t;
	}
	set(e) {
		this.passiveEffect ? this.passiveEffect(e, this.updateAndNotify) : this.updateAndNotify(e);
	}
	setWithVelocity(e, t, n) {
		this.set(t), this.prev = void 0, this.prevFrameValue = e, this.prevUpdatedAt = this.updatedAt - n;
	}
	jump(e, t = !0) {
		t && (this.updatedAt = A.now(), this.stop()), this.updateAndNotify(e), this.prev = e, this.prevUpdatedAt = this.prevFrameValue = void 0, this.stopPassiveEffect?.();
	}
	dirty() {
		let { current: e, changeSubscriber: t } = this;
		t ? t(e) : this.events.change?.notify(e);
	}
	addDependent(e) {
		(this.dependents ||= /* @__PURE__ */ new Set()).add(e);
	}
	removeDependent(e) {
		this.dependents?.delete(e);
	}
	get() {
		$a.current?.push(this);
		let e = this.animation?.liveValue?.();
		return e === void 0 ? this.current : e;
	}
	getCurrent() {
		return this.current;
	}
	getPrevious() {
		return this.prev;
	}
	getVelocity() {
		let e = A.now();
		if (!this.canTrackVelocity || this.prevFrameValue === void 0 || e - this.updatedAt > Za) return 0;
		let t = Math.min(this.updatedAt - this.prevUpdatedAt, Za);
		return /* @__PURE__ */ lt(parseFloat(this.current) - parseFloat(this.prevFrameValue), t);
	}
	start(e) {
		return new Promise((t) => this.run(e, t));
	}
	run(e, t) {
		this.stop(), this.hasAnimated = !0;
		let n = !1, r;
		r = e(() => {
			n = !0, this.events.animationComplete?.notify(), this.animation === r && (this.animation = void 0), t?.();
		}), n || (this.animation = r), this.events.animationStart?.notify();
	}
	stop() {
		this.animation && (this.animation.stop(), this.events.animationCancel?.notify()), this.animation = void 0;
	}
	isAnimating() {
		return !!this.animation;
	}
	destroy() {
		this.dependents?.clear(), this.events.destroy?.notify(), this.clearListeners(), this.stop(), this.stopPassiveEffect?.();
	}
};
function to(e, t) {
	return new eo(e, t);
}
// node_modules/motion-dom/dist/es/animation/utils/resolve-transition.mjs
function no(e, t) {
	if (e?.inherit && t) {
		let { inherit: n, ...r } = e;
		return {
			...t,
			...r
		};
	}
	return e;
}
// node_modules/motion-dom/dist/es/animation/utils/get-value-transition.mjs
function ro(e, t) {
	let n = e?.[t] ?? e?.default ?? e;
	return n === e ? n : no(n, e);
}
// node_modules/motion-dom/dist/es/animation/utils/default-transitions.mjs
var io = {
	type: "spring",
	stiffness: 500,
	damping: 25,
	restSpeed: 10
}, ao = (e) => ({
	type: "spring",
	stiffness: 550,
	damping: e === 0 ? 2 * Math.sqrt(550) : 30,
	restSpeed: 10
}), oo = {
	type: "keyframes",
	duration: .8
}, so = {
	type: "keyframes",
	ease: [
		.25,
		.1,
		.35,
		1
	],
	duration: .3
}, co = (e, { keyframes: t }) => t.length > 2 ? oo : wi.has(e) ? e.startsWith("scale") ? ao(t[1]) : io : so, lo = /* @__PURE__ */ new Set([
	"when",
	"delay",
	"delayChildren",
	"staggerChildren",
	"staggerDirection",
	"repeat",
	"repeatType",
	"repeatDelay",
	"from",
	"elapsed",
	"out",
	"mixer"
]);
function uo(e) {
	for (let t in e) if (!lo.has(t)) return !0;
	return !1;
}
// node_modules/motion-dom/dist/es/animation/interfaces/motion-value.mjs
var fo = (e, t, n, r = {}, i, a) => (o) => {
	let s = ro(r, e) || {}, c = s.delay || r.delay || 0, { elapsed: l = 0 } = r;
	l -= /* @__PURE__ */ st(c);
	let u = {
		keyframes: Array.isArray(n) ? n : [null, n],
		ease: "easeOut",
		velocity: t.getVelocity(),
		...s,
		delay: -l,
		onUpdate: (e) => {
			t.set(e), s.onUpdate && s.onUpdate(e);
		},
		onComplete: () => {
			o(), s.onComplete && s.onComplete();
		},
		name: e,
		motionValue: t,
		element: a ? void 0 : i,
		hasOnUpdate: !!s.onUpdate
	};
	uo(s) || Object.assign(u, co(e, u)), u.duration &&= /* @__PURE__ */ st(u.duration), u.repeatDelay &&= /* @__PURE__ */ st(u.repeatDelay), u.from !== void 0 && (u.keyframes[0] = u.from);
	let d = !1;
	if ((u.type === !1 || u.duration === 0 && !u.repeatDelay) && (sa(u), u.delay === 0 && (d = !0)), (Qe.instantAnimations || Qe.skipAnimations || i?.shouldSkipAnimations || s.skipAnimations) && (d = !0, sa(u), u.delay = 0), u.allowFlatten = !s.type && !s.ease, d && !a && t.get() !== void 0) {
		let e = Rr(u.keyframes, s);
		if (e !== void 0) {
			P.update(() => {
				u.onUpdate(e), u.onComplete();
			});
			return;
		}
	}
	return s.isSync ? new Yr(u) : new Ya(u);
}, po = /^var\(--(?:([\w-]+)|([\w-]+), ?([a-zA-Z\d ()%#.,-]+))\)/u;
function mo(e) {
	let t = po.exec(e);
	if (!t) return [,];
	let [, n, r, i] = t;
	return [`--${n ?? r}`, i];
}
function ho(e, t, n = 1) {
	let [r, i] = mo(e);
	if (!r) return;
	let a = window.getComputedStyle(t).getPropertyValue(r);
	if (a) {
		let e = a.trim();
		return $e(e) ? parseFloat(e) : e;
	}
	return It(i) ? ho(i, t, n + 1) : i;
}
// node_modules/motion-dom/dist/es/render/utils/resolve-variants.mjs
function go(e) {
	let t = [{}, {}];
	return e?.values.forEach((e, n) => {
		t[0][n] = e.get(), t[1][n] = e.getVelocity();
	}), t;
}
function L(e, t, n, r) {
	let i = (t) => typeof t == "function" ? t(n === void 0 ? e.custom : n, ...go(r)) : t;
	return t = i(t), typeof t == "string" && (t = e.variants && e.variants[t]), i(t);
}
// node_modules/motion-dom/dist/es/render/utils/resolve-dynamic-variants.mjs
function R(e, t, n) {
	return L(e.getProps(), t, n, e);
}
var _o = (e, t) => t === "exit" ? e.presenceContext?.custom : void 0, vo = /* @__PURE__ */ new Set([
	"width",
	"height",
	"top",
	"left",
	"right",
	"bottom",
	...Ci
]), yo = (e) => Array.isArray(e);
// node_modules/motion-dom/dist/es/render/utils/setters.mjs
function bo(e, t, n) {
	e.hasValue(t) ? e.getValue(t).set(n) : e.addValue(t, to(n));
}
function xo(e) {
	return yo(e) ? e[e.length - 1] || 0 : e;
}
function So(e, t) {
	let { transitionEnd: n = {}, transition: r = {}, ...i } = R(e, t) || {};
	i = {
		...i,
		...n
	};
	for (let t in i) bo(e, t, xo(i[t]));
}
// node_modules/motion-dom/dist/es/value/utils/is-motion-value.mjs
var Co = (e) => !!(e && e.getVelocity);
// node_modules/motion-dom/dist/es/value/will-change/is.mjs
function wo(e) {
	return !!(Co(e) && e.add);
}
// node_modules/motion-dom/dist/es/value/will-change/add-will-change.mjs
function To(e, t) {
	let n = e.getValue("willChange");
	if (wo(n)) return n.add(t);
	if (!n && Qe.WillChange) {
		let n = new Qe.WillChange("auto");
		e.addValue("willChange", n), n.add(t);
	}
}
// node_modules/motion-dom/dist/es/animation/optimized-appear/data-id.mjs
var Eo = "data-framer-appear-id";
// node_modules/motion-dom/dist/es/animation/optimized-appear/get-appear-id.mjs
function Do(e) {
	return e.props[Eo];
}
// node_modules/motion-dom/dist/es/animation/interfaces/visual-element-target.mjs
var Oo = typeof window < "u";
function ko({ protectedKeys: e, needsAnimating: t }, n) {
	let r = n in e && !t[n];
	return t[n] = !1, r;
}
function Ao(e, t, { delay: n = 0, transitionOverride: r, type: i } = {}) {
	let { transition: a, transitionEnd: o, ...s } = t, c = e.getDefaultTransition();
	a = a ? no(a, c) : c;
	let l = a?.reduceMotion, u = a?.skipAnimations;
	r && (a = r);
	let d = [], f = i && e.animationState?.getState()[i], p = a?.path;
	p && (p.animateValues ? p.animateValues((t) => e.getValue(t, e.latestValues[t] ?? 0), s, a, n, d) : p.animateVisualElement?.(e, s, a, n, d));
	for (let t in s) {
		let r = e.getValue(t, e.latestValues[t] ?? null), i = s[t];
		if (i === void 0 || f && ko(f, t)) continue;
		let o = {
			delay: n,
			...ro(f?.out[t] || a || {}, t)
		};
		u && (o.skipAnimations = !0);
		let c = r.get();
		if (c !== void 0 && !r.isAnimating() && !Array.isArray(i) && i === c && !o.velocity) {
			P.update(() => r.set(i));
			continue;
		}
		let p = !1;
		if (Oo && window.MotionHandoffAnimation) {
			let n = Do(e);
			if (n) {
				let e = window.MotionHandoffAnimation(n, t, P);
				e !== null && (o.startTime = e, p = !0);
			}
		}
		To(e, t);
		let m = l ?? e.shouldReduceMotion;
		r.run(fo(t, r, i, m && vo.has(t) ? { type: !1 } : o, e, p));
		let h = r.animation;
		h && d.push(h);
	}
	if (o) {
		let t = () => P.update(() => {
			o && So(e, o);
		});
		d.length ? Promise.all(d).then(t) : t();
	}
	return d;
}
// node_modules/motion-dom/dist/es/animation/interfaces/visual-element-variant.mjs
function jo(e, t, n = {}) {
	let r = R(e, t, _o(e, n.type)), i = n.transitionOverride || (r?.transition ?? (e.getDefaultTransition() || {})), a = () => Promise.all(r ? Ao(e, r, n) : []), o = (r = 0) => {
		let { variantChildren: a } = e, { delayChildren: o = 0, staggerChildren: s, staggerDirection: c } = i, l = [];
		return a?.forEach((e) => {
			e.notify("AnimationStart", t), l.push(jo(e, t, {
				...n,
				delay: r + (typeof o == "function" ? 0 : o) + Xa(a, e, o, s, c)
			}).then(() => e.notify("AnimationComplete", t)));
		}), Promise.all(l);
	}, { when: s } = i;
	return s ? s === "beforeChildren" ? a().then(() => o()) : o().then(a) : Promise.all([a(), o(n.delay)]);
}
// node_modules/motion-dom/dist/es/animation/interfaces/visual-element.mjs
function Mo(e, t, n = {}) {
	return e.notify("AnimationStart", t), (Array.isArray(t) ? Promise.all(t.map((t) => jo(e, t, n))) : typeof t == "string" ? jo(e, t, n) : Promise.all(Ao(e, R(e, t, n.custom), n))).then(() => {
		e.notify("AnimationComplete", t);
	});
}
// node_modules/motion-dom/dist/es/value/types/auto.mjs
var No = {
	test: (e) => e === "auto",
	parse: (e) => e
}, Po = (e) => (t) => t.test(e), Fo = [
	zt,
	j,
	tn,
	en,
	rn,
	nn,
	No
], Io = (e) => Fo.find(Po(e));
// node_modules/motion-dom/dist/es/animation/keyframes/utils/is-none.mjs
function Lo(e) {
	return typeof e == "number" ? e === 0 : e === null || e === "none" || e === "0" || tt(e);
}
// node_modules/motion-dom/dist/es/animation/keyframes/utils/make-none-animatable.mjs
var Ro = /* @__PURE__ */ new Set([
	"auto",
	"none",
	"0"
]);
function zo(e, t, n) {
	let r = 0, i;
	for (; r < e.length && !i;) {
		let t = e[r];
		typeof t == "string" && !Ro.has(t) && _n(t) && (i = e[r]), r++;
	}
	if (i && n) for (let r of t) e[r] !== i && (e[r] = ui(n, i));
}
// node_modules/motion-dom/dist/es/animation/keyframes/DOMKeyframesResolver.mjs
var Bo = class extends Bi {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i, !0);
	}
	scheduleResolve() {
		if (this.canReadNow() && (this.readKeyframes(), !this.needsMeasurement)) return this.complete();
		super.scheduleResolve();
	}
	canReadNow() {
		let { unresolvedKeyframes: e, element: t, motionValue: n } = this, r = e[0] ?? n?.get();
		if (!t?.current || r === void 0) return !1;
		for (let t = 0; t < e.length; t++) if (Rt(t ? e[t] : r)) return !1;
		return !0;
	}
	readKeyframes() {
		let { unresolvedKeyframes: e, element: t, name: n } = this;
		if (!t?.current) return;
		super.readKeyframes();
		for (let n = 0; n < e.length; n++) {
			let r = e[n];
			if (typeof r == "string" && (r = r.trim(), It(r))) {
				let i = ho(r, t.current);
				i !== void 0 && (e[n] = i), n === e.length - 1 && (this.finalKeyframe = r);
			}
		}
		if (this.resolveNoneKeyframes(), !vo.has(n) || e.length !== 2) return;
		let [r, i] = e;
		if (typeof r == "number" && typeof i == "number") return;
		let a = Io(r), o = Io(i);
		if (Rt(r) !== Rt(i) && Ni[n]) this.needsMeasurement = !0;
		else if (a !== o) {
			if (Ti(a) && Ti(o)) for (let t = 0; t < e.length; t++) {
				let n = e[t];
				typeof n == "string" && (e[t] = parseFloat(n));
			}
			else Ni[n] && (this.needsMeasurement = !0);
		}
	}
	resolveNoneKeyframes() {
		let { unresolvedKeyframes: e, name: t } = this, n = [];
		for (let t = 0; t < e.length; t++) (e[t] === null || Lo(e[t])) && n.push(t);
		n.length && zo(e, n, t);
	}
	measure() {
		let { element: e, name: t } = this;
		return Ni[t](window.getComputedStyle(e.current), () => e.measureViewportBox());
	}
	measureInitialState() {
		let { element: e, unresolvedKeyframes: t, name: n } = this;
		if (!e?.current) return;
		n === "height" && (this.suspendedScrollY = window.pageYOffset), this.measuredOrigin = this.measure(), t[0] = this.measuredOrigin;
		let r = t[t.length - 1];
		r !== void 0 && this.motionValue?.jump(r, !1);
	}
	measureEndState() {
		let { element: e, unresolvedKeyframes: t } = this;
		if (!e?.current) return;
		this.motionValue?.jump(this.measuredOrigin, !1);
		let n = t.length - 1, r = t[n];
		t[n] = this.measure(), r !== null && this.finalKeyframe === void 0 && (this.finalKeyframe = r), this.resolveNoneKeyframes();
	}
}, Vo = [
	"borderTopLeftRadius",
	"borderTopRightRadius",
	"borderBottomRightRadius",
	"borderBottomLeftRadius"
];
// node_modules/motion-dom/dist/es/utils/is-html-element.mjs
function Ho(e) {
	return et(e) && "offsetHeight" in e && !("ownerSVGElement" in e);
}
// node_modules/motion-dom/dist/es/utils/is-svg-element.mjs
function Uo(e) {
	return et(e) && "ownerSVGElement" in e;
}
// node_modules/motion-dom/dist/es/scope/active.mjs
var Wo = {};
function Go(e) {
	return Wo.current?.add(e), e;
}
var Ko = (e) => Wo.current ? Wo.current.bind(e) : e;
// node_modules/motion-dom/dist/es/utils/resolve-elements.mjs
function qo(e, t, n) {
	if (e == null) return [];
	if (e instanceof EventTarget) return [e];
	if (typeof e == "string") {
		let r = t ? t.current : Wo.current?.root || document, i = n?.[e] ?? r.querySelectorAll(e);
		return i ? Array.from(i) : [];
	}
	return Array.from(e).filter((e) => e != null);
}
// node_modules/motion-dom/dist/es/render/dom/utils/camel-to-dash.mjs
function Jo(e) {
	return e.replace(/([A-Z])/g, (e) => `-${e.toLowerCase()}`);
}
// node_modules/motion-dom/dist/es/render/html/utils/build-styles.mjs
function Yo(e, t, n) {
	let { style: r, vars: i, transformOrigin: a } = e, o = !1, s = !1;
	for (let e in t) {
		let n = t[e];
		if (wi.has(e)) o = !0;
		else if (Pt(e)) i[e] = n;
		else {
			let t = ha(n, ri[e]);
			e.startsWith("origin") ? (s = !0, a[e] = t) : r[e] = t;
		}
	}
	if (t.transform || (o || n ? r.transform = xa(t, e.transform, n) : r.transform &&= "none"), s) {
		let { originX: e = "50%", originY: t = "50%", originZ: n = 0 } = a;
		r.transformOrigin = `${e} ${t} ${n}`;
	}
}
// node_modules/motion-dom/dist/es/render/svg/utils/path.mjs
var Xo = {
	offset: "stroke-dashoffset",
	array: "stroke-dasharray"
}, Zo = {
	offset: "strokeDashoffset",
	array: "strokeDasharray"
};
function Qo(e, t, n = 1, r = 0, i = !0) {
	e.pathLength = 1;
	let a = i ? Xo : Zo;
	e[a.offset] = `${-r}`, e[a.array] = `${t} ${n}`;
}
// node_modules/motion-dom/dist/es/render/svg/utils/build-attrs.mjs
var $o = [
	"transform",
	"opacity",
	"clipPath",
	"filter",
	"offsetDistance",
	"offsetPath",
	"offsetRotate",
	"offsetAnchor"
];
function es(e, { attrX: t, attrY: n, attrScale: r, pathLength: i, pathSpacing: a = 1, pathOffset: o = 0, ...s }, c, l, u) {
	if (Yo(e, s, l), c) {
		e.style.viewBox && (e.attrs.viewBox = e.style.viewBox);
		return;
	}
	e.attrs = e.style, e.style = {};
	let { attrs: d, style: f } = e;
	for (let e of $o) d[e] !== void 0 && (f[e] = d[e], delete d[e]);
	(f.transform || d.transformOrigin) && (f.transformOrigin = d.transformOrigin ?? "50% 50%", delete d.transformOrigin), f.transform && (f.transformBox = u?.transformBox ?? "fill-box", delete d.transformBox), t !== void 0 && (d.x = t), n !== void 0 && (d.y = n), r !== void 0 && (d.scale = r), i !== void 0 && Qo(d, i, a, o, !1);
}
// node_modules/motion-dom/dist/es/projection/geometry/conversion.mjs
function ts({ top: e, left: t, right: n, bottom: r }) {
	return {
		x: {
			min: t,
			max: n
		},
		y: {
			min: e,
			max: r
		}
	};
}
function ns({ x: e, y: t }) {
	return {
		top: t.min,
		right: e.max,
		bottom: t.max,
		left: e.min
	};
}
function rs(e, t) {
	if (!t) return e;
	let n = t({
		x: e.left,
		y: e.top
	}), r = t({
		x: e.right,
		y: e.bottom
	});
	return {
		top: n.y,
		left: n.x,
		bottom: r.y,
		right: r.x
	};
}
// node_modules/motion-dom/dist/es/projection/utils/has-transform.mjs
function is(e) {
	return e === void 0 || e === 1;
}
function as({ scale: e, scaleX: t, scaleY: n }) {
	return !is(e) || !is(t) || !is(n);
}
var os = [
	"rotate",
	"rotateX",
	"rotateY",
	"rotateZ",
	"skewX",
	"skewY"
];
function ss(e) {
	return as(e) || ls(e) || cs(e);
}
function cs(e) {
	return e.z || e.rotate || e.rotateX || e.rotateY || e.rotateZ || e.skewX || e.skewY;
}
function ls(e) {
	return us(e.x) || us(e.y);
}
function us(e) {
	return e && e !== "0%";
}
// node_modules/motion-dom/dist/es/projection/geometry/delta-apply.mjs
function ds(e, t, n) {
	return n + t * (e - n);
}
function fs(e, t, n, r, i) {
	return i !== void 0 && (e = ds(e, i, r)), ds(e, n, r) + t;
}
function ps(e, t = 0, n = 1, r, i) {
	e.min = fs(e.min, t, n, r, i), e.max = fs(e.max, t, n, r, i);
}
function ms(e, { x: t, y: n }) {
	ps(e.x, t.translate, t.scale, t.originPoint), ps(e.y, n.translate, n.scale, n.originPoint);
}
var hs = .999999999999, gs = 1.0000000000001;
function _s(e, t, n, r = !1) {
	let i = n.length;
	if (!i) return;
	t.x = t.y = 1;
	let a, o;
	for (let s = 0; s < i; s++) a = n[s], o = a.projectionDelta, a.options.visualElement?.props.style?.display !== "contents" && (r === !0 && a.options.layoutScroll && a.scroll && a !== a.root && (vs(e.x, -a.scroll.offset.x), vs(e.y, -a.scroll.offset.y)), o && (t.x *= o.x.scale, t.y *= o.y.scale, ms(e, o)), r && (r.path?.[s] || r) !== a && ss(a.latestValues) && xs(e, a.latestValues, a.layout?.layoutBox));
	t.x < gs && t.x > hs && (t.x = 1), t.y < gs && t.y > hs && (t.y = 1);
}
function vs(e, t) {
	e.min += t, e.max += t;
}
function ys(e, t, n, r, i = .5) {
	ps(e, t, n, N(e.min, e.max, i), r);
}
function bs(e, t) {
	return typeof e == "string" ? parseFloat(e) / 100 * (t.max - t.min) : e;
}
function xs(e, t, n) {
	let r = n ?? e;
	ys(e.x, bs(t.x, r.x), t.scaleX, t.scale, t.originX), ys(e.y, bs(t.y, r.y), t.scaleY, t.scale, t.originY);
}
// node_modules/motion-dom/dist/es/projection/utils/measure.mjs
function Ss(e, t) {
	return ts(rs(e.getBoundingClientRect(), t));
}
function Cs(e, t, n) {
	let r = Ss(e, n), { scroll: i } = t;
	return i && (vs(r.x, i.offset.x), vs(r.y, i.offset.y)), r;
}
var ws = () => ({
	x: document.documentElement.scrollLeft || document.body?.scrollLeft || 0,
	y: document.documentElement.scrollTop || document.body?.scrollTop || 0
}), { schedule: Ts, cancel: Es } = /* @__PURE__ */ Jn(queueMicrotask, !1);
// node_modules/motion-dom/dist/es/animation/animate/single-value.mjs
function Ds(e, t, n) {
	let r = Co(e) ? e : to(e);
	return r.run(fo("", r, t, n)), r.animation;
}
// node_modules/motion-dom/dist/es/projection/styles/scale-correction.mjs
var Os = {}, ks = {
	value: null,
	addProjectionMetrics: null,
	countProjection: void 0
};
// node_modules/motion-dom/dist/es/utils/delay.mjs
function As(e, t) {
	let n = A.now();
	e = Ko(e);
	let r = ({ timestamp: i }) => {
		let a = i - n;
		a >= t && (Yn(r), e(a - t));
	};
	return P.setup(r, !0), Go(() => Yn(r));
}
// node_modules/motion-dom/dist/es/utils/is-ref-object.mjs
function js(e) {
	return e && typeof e == "object" && Object.prototype.hasOwnProperty.call(e, "current");
}
// node_modules/motion-dom/dist/es/utils/is-svg-svg-element.mjs
function Ms(e) {
	return Uo(e) && e.tagName === "svg";
}
// node_modules/motion-dom/dist/es/value/utils/resolve-motion-value.mjs
function Ns(e) {
	return Co(e) ? e.get() : e;
}
// node_modules/motion-dom/dist/es/value/utils/as-number.mjs
var Ps = (e) => typeof e == "number" ? e : parseFloat(e), Fs = Vo.length, Is = (e) => typeof e == "number" || j.test(e);
function Ls(e, t, n, r, i, a) {
	i ? (e.opacity = N(0, n.opacity ?? 1, zs(r)), e.opacityExit = N(t.opacity ?? 1, 0, Bs(r))) : a && (e.opacity = N(t.opacity ?? 1, n.opacity ?? 1, r));
	for (let i = 0; i < Fs; i++) {
		let a = Vo[i], o = Rs(t, a), s = Rs(n, a);
		(o !== void 0 || s !== void 0) && (o ||= 0, s ||= 0, o === 0 || s === 0 || Is(o) === Is(s) ? (e[a] = Math.max(N(Ps(o), Ps(s), r), 0), (tn.test(s) || tn.test(o)) && (e[a] += "%")) : e[a] = s);
	}
	for (let i = 0; i < os.length; i++) {
		let a = os[i];
		(t[a] || n[a]) && (e[a] = N(t[a] || 0, n[a] || 0, r));
	}
}
function Rs(e, t) {
	return e[t] === void 0 ? e.borderRadius : e[t];
}
var zs = /*@__PURE__*/ Vs(0, .5, yt), Bs = /*@__PURE__*/ Vs(.5, .95, rt);
function Vs(e, t, n) {
	return (r) => r < e ? 0 : r > t ? 1 : n(/* @__PURE__ */ at(e, t, r));
}
// node_modules/motion-dom/dist/es/projection/animation/layout-velocity.mjs
var Hs = (e, t, { x: n, y: r }) => {
	let i = e * e + t * t;
	return i < 1 ? 0 : -1e3 * (n * e + r * t) / i;
}, Us = (e, t = 300) => {
	let n = Ze(.25, 2, t / 300), { stiffness: r, damping: i } = wr({
		...e,
		duration: e.duration && /* @__PURE__ */ st(e.duration)
	});
	return {
		...e,
		stiffness: r,
		damping: i * Math.sqrt(n),
		mass: n
	};
};
// node_modules/motion-dom/dist/es/projection/geometry/copy.mjs
function Ws(e, t) {
	e.min = t.min, e.max = t.max;
}
function Gs(e, t) {
	Ws(e.x, t.x), Ws(e.y, t.y);
}
function Ks(e, t) {
	e.translate = t.translate, e.scale = t.scale, e.originPoint = t.originPoint, e.origin = t.origin;
}
// node_modules/motion-dom/dist/es/projection/geometry/delta-calc.mjs
var qs = .9999, Js = 1.0001, Ys = -.01, Xs = .01;
function Zs(e) {
	return e.max - e.min;
}
function Qs(e, t, n) {
	return Math.abs(e - t) <= n;
}
function $s(e, t, n, r = .5) {
	e.origin = r, e.originPoint = N(t.min, t.max, e.origin), e.scale = Zs(n) / Zs(t), e.translate = N(n.min, n.max, e.origin) - e.originPoint, (e.scale >= qs && e.scale <= Js || isNaN(e.scale)) && (e.scale = 1), (e.translate >= Ys && e.translate <= Xs || isNaN(e.translate)) && (e.translate = 0);
}
function ec(e, t, n, r) {
	$s(e.x, t.x, n.x, r?.originX), $s(e.y, t.y, n.y, r?.originY);
}
function tc(e, t, n, r = 0) {
	e.min = (r ? N(n.min, n.max, r) : n.min) + t.min, e.max = e.min + Zs(t);
}
function nc(e, t, n, r) {
	tc(e.x, t.x, n.x, r?.x), tc(e.y, t.y, n.y, r?.y);
}
function rc(e, t, n, r = 0) {
	let i = r ? N(n.min, n.max, r) : n.min;
	e.min = t.min - i, e.max = e.min + Zs(t);
}
function ic(e, t, n, r) {
	rc(e.x, t.x, n.x, r?.x), rc(e.y, t.y, n.y, r?.y);
}
// node_modules/motion-dom/dist/es/projection/geometry/delta-remove.mjs
function ac(e, t, n, r, i) {
	return e -= t, e = ds(e, 1 / n, r), i !== void 0 && (e = ds(e, 1 / i, r)), e;
}
function oc(e, t = 0, n = 1, r = .5, i, a = e, o = e) {
	if (tn.test(t) && (t = parseFloat(t), t = N(o.min, o.max, t / 100) - o.min), typeof t != "number") return;
	let s = N(a.min, a.max, r);
	e === a && (s -= t), e.min = ac(e.min, t, n, s, i), e.max = ac(e.max, t, n, s, i);
}
function sc(e, t, [n, r, i], a, o) {
	oc(e, t[n], t[r], t[i], t.scale, a, o);
}
var cc = [
	"x",
	"scaleX",
	"originX"
], lc = [
	"y",
	"scaleY",
	"originY"
];
function uc(e, t, n, r) {
	sc(e.x, t, cc, n?.x, r?.x), sc(e.y, t, lc, n?.y, r?.y);
}
// node_modules/motion-dom/dist/es/projection/geometry/round.mjs
var dc = (e) => typeof navigator < "u" && navigator.userAgent && navigator.userAgent.toLowerCase().includes(e), fc = dc("applewebkit/") && !dc("chrome/") ? Math.round : rt;
function pc(e) {
	e.min = fc(e.min), e.max = fc(e.max);
}
function mc(e) {
	pc(e.x), pc(e.y);
}
// node_modules/motion-dom/dist/es/projection/geometry/models.mjs
var hc = () => ({
	translate: 0,
	scale: 1,
	origin: 0,
	originPoint: 0
}), gc = () => ({
	x: hc(),
	y: hc()
}), _c = () => ({
	min: 0,
	max: 0
}), vc = () => ({
	x: _c(),
	y: _c()
});
// node_modules/motion-dom/dist/es/projection/geometry/utils.mjs
function yc(e) {
	return e.translate === 0 && e.scale === 1;
}
function bc(e) {
	return yc(e.x) && yc(e.y);
}
function xc(e, t) {
	return e.min === t.min && e.max === t.max;
}
function Sc(e, t) {
	return xc(e.x, t.x) && xc(e.y, t.y);
}
function Cc(e, t) {
	return Math.round(e.min) === Math.round(t.min) && Math.round(e.max) === Math.round(t.max);
}
function wc(e, t) {
	return Cc(e.x, t.x) && Cc(e.y, t.y);
}
function Tc(e) {
	return Zs(e.x) / Zs(e.y);
}
function Ec(e, t) {
	return e.translate === t.translate && e.scale === t.scale && e.originPoint === t.originPoint;
}
// node_modules/motion-dom/dist/es/projection/shared/stack.mjs
var Dc = class {
	constructor() {
		this.members = [];
	}
	add(e) {
		Ye(this.members, e);
		for (let t = this.members.length - 1; t >= 0; t--) {
			let n = this.members[t];
			if (n === e || n === this.lead || n === this.prevLead) continue;
			let r = n.instance;
			r && r.isConnected !== !1 || n.snapshot || (Xe(this.members, n), n.unmount());
		}
		e.scheduleRender();
	}
	remove(e) {
		if (Xe(this.members, e), e === this.prevLead && (this.prevLead = void 0), e === this.lead) {
			let e = this.members[this.members.length - 1];
			e && this.promote(e);
		}
	}
	relegate(e) {
		for (let t = this.members.indexOf(e) - 1; t >= 0; t--) {
			let e = this.members[t];
			if (e.isPresent !== !1 && e.instance?.isConnected !== !1) return this.promote(e), !0;
		}
		return !1;
	}
	promote(e, t) {
		let n = this.lead;
		if (e !== n && (this.prevLead = n, this.lead = e, e.show(), n)) {
			n.updateSnapshot(), e.scheduleRender();
			let { layoutDependency: r } = n.options, { layoutDependency: i } = e.options;
			(r === void 0 || r !== i) && (e.resumeFrom = n, t && (n.preserveOpacity = !0), n.snapshot && (e.snapshot = n.snapshot, e.snapshot.latestValues = n.animationValues || n.latestValues), e.root?.isUpdating && (e.isLayoutDirty = !0)), e.options.crossfade === !1 && n.hide();
		}
	}
	exitAnimationComplete() {
		this.members.forEach((e) => {
			e.options.onExitComplete?.(), e.resumingFrom?.options.onExitComplete?.();
		});
	}
	scheduleRender() {
		this.members.forEach((e) => e.instance && e.scheduleRender(!1));
	}
	removeLeadSnapshot() {
		this.lead?.snapshot && (this.lead.snapshot = void 0);
	}
};
// node_modules/motion-dom/dist/es/projection/styles/scale-border-radius.mjs
function Oc(e, t) {
	return t.max === t.min ? 0 : e / (t.max - t.min) * 100;
}
var kc = { correct: (e, t) => {
	if (!t.target) return e;
	if (typeof e == "string") {
		if (j.test(e)) e = parseFloat(e);
		else return e;
	}
	return `${Oc(e, t.target.x)}% ${Oc(e, t.target.y)}%`;
} }, Ac = {
	borderRadius: /* @__PURE__ */ Object.assign({}, kc, { applyTo: /* @__PURE__ */ Vo.slice() }),
	borderTopLeftRadius: kc,
	borderTopRightRadius: kc,
	borderBottomLeftRadius: kc,
	borderBottomRightRadius: kc,
	boxShadow: { correct: (e, { treeScale: t, projectionDelta: n }) => {
		let r = e, i = Tn.parse(e);
		if (i.length > 5) return r;
		let a = Tn.createTransformer(e), o = typeof i[0] == "number" ? 0 : 1, s = n.x.scale * t.x, c = n.y.scale * t.y;
		i[0 + o] /= s, i[1 + o] /= c;
		let l = N(s, c, .5);
		return typeof i[2 + o] == "number" && (i[2 + o] /= l), typeof i[3 + o] == "number" && (i[3 + o] /= l), a(i);
	} }
};
// node_modules/motion-dom/dist/es/projection/styles/transform.mjs
function jc(e, t, n) {
	let r = "", i = e.x.translate / t.x, a = e.y.translate / t.y, o = n?.z || 0;
	(i || a || o) && (r = `translate3d(${i}px, ${a}px, ${o}px) `);
	let s = "";
	if (n) {
		let { transformPerspective: e } = n;
		e && (r = `perspective(${e}px) ${r}`);
		for (let e = 0; e < os.length; e++) {
			let t = os[e], r = n[t];
			r && (s += `${t}(${r}deg) `), !e && n.pathRotation && (s += `rotate(${n.pathRotation}deg) `);
		}
	}
	if (s) {
		(t.x !== 1 || t.y !== 1) && (r += `scale(${1 / t.x}, ${1 / t.y}) `), r += s;
		let n = e.x.scale * t.x, i = e.y.scale * t.y;
		(n !== 1 || i !== 1) && (r += `scale(${n}, ${i})`);
	} else e.x.scale !== 1 || e.y.scale !== 1 ? r += `scale(${e.x.scale}, ${e.y.scale})` : r || t.x === 1 && t.y === 1 || (r = "scale(1, 1)");
	return r || "none";
}
// node_modules/motion-dom/dist/es/projection/utils/each-axis.mjs
function Mc(e) {
	return [e("x"), e("y")];
}
// node_modules/motion-dom/dist/es/projection/utils/compare-by-depth.mjs
var Nc = (e, t) => e.depth - t.depth, Pc = class {
	constructor() {
		this.children = [], this.isDirty = !1;
	}
	add(e) {
		Ye(this.children, e), this.isDirty = !0;
	}
	remove(e) {
		Xe(this.children, e), this.isDirty = !0;
	}
	forEach(e) {
		this.isDirty && this.children.sort(Nc), this.isDirty = !1, this.children.forEach(e);
	}
}, Fc = {
	hasAnimatedSinceResize: !0,
	hasEverUpdated: !1
}, Ic = [
	"z",
	"skew",
	"skewZ"
], Lc = 1e3, Rc = 0;
function zc(e, t, n, r) {
	let { latestValues: i } = t;
	i[e] && (n[e] = i[e], t.setStaticValue(e, 0), r && (r[e] = 0));
}
var Bc = (e) => e.instance && Sa.get(e.instance)?.demote() && e.resetSkewAndRotation();
function Vc(e) {
	if (e.hasCheckedOptimisedAppear = !0, e.root === e) return;
	let { visualElement: t } = e.options;
	if (!t) return;
	let n = Do(t);
	if (window.MotionHasOptimisedAnimation(n, "transform")) {
		let { layout: t, layoutId: r } = e.options;
		window.MotionCancelOptimisedAnimation(n, "transform", P, !(t || r));
	}
	let { parent: r } = e;
	r && !r.hasCheckedOptimisedAppear && Vc(r);
}
function Hc(e) {
	if (e) return e.options.allowProjection === !1 ? Hc(e.parent) : e.projection;
}
function z({ attachResizeListener: e, defaultParent: t, measureScroll: n, checkIsScrollRoot: r, resetTransform: i }) {
	return Object.assign(Os, {
		...Ac,
		...Os
	}), class {
		static create(e, t, n) {
			let { layoutId: r, layout: i, drag: a, dragConstraints: o, layoutScroll: s, layoutRoot: c, layoutAnchor: l, layoutCrossfade: u } = t, d = e.projection = new this(e.latestValues, t["data-framer-portal-id"] ? void 0 : Hc(e.parent));
			d.setOptions({
				layoutId: r,
				layout: i,
				alwaysMeasureLayout: !!a || o && js(o),
				visualElement: e,
				animationType: typeof i == "string" ? i : "both",
				initialPromotionConfig: n,
				crossfade: u,
				layoutScroll: s,
				layoutRoot: c,
				layoutAnchor: l
			});
			let f = d.getStack()?.lead;
			f && !d.root.isUpdateBlocked() && (f.willUpdate(), f.scheduleCheckAfterUnmount());
		}
		constructor(e = {}, n = t?.()) {
			this.id = Rc++, this.animationId = 0, this.animationCommitId = 0, this.children = /* @__PURE__ */ new Set(), this.options = {}, this.isTreeAnimating = !1, this.isAnimationBlocked = !1, this.isLayoutDirty = !1, this.isProjectionDirty = !1, this.isSharedProjectionDirty = !1, this.isTransformDirty = !1, this.updateManuallyBlocked = !1, this.updateBlockedByResize = !1, this.isUpdating = !1, this.isSVG = !1, this.needsReset = !1, this.shouldResetTransform = !1, this.hasCheckedOptimisedAppear = !1, this.treeScale = {
				x: 1,
				y: 1
			}, this.eventHandlers = /* @__PURE__ */ new Map(), this.hasTreeAnimated = !1, this.updateScheduled = !1, this.scheduleUpdate = () => this.update(), this.projectionUpdateScheduled = !1, this.checkUpdateFailed = () => {
				this.isUpdating && (this.isUpdating = !1, this.clearAllSnapshots());
			}, this.updateProjection = () => {
				this.projectionUpdateScheduled = !1, this.nodes.forEach(Gc), this.nodes.forEach(nl), this.nodes.forEach(rl), this.nodes.forEach(Kc), ks.countProjection?.();
			}, this.resolvedRelativeTargetAt = 0, this.hasProjected = !1, this.isVisible = !0, this.animationProgress = 0, this.sharedNodes = /* @__PURE__ */ new Map(), this.latestValues = e, this.root = n ? n.root || n : this, this.path = n ? [...n.path, n] : [], this.parent = n, this.depth = n ? n.depth + 1 : 0;
			for (let e = 0; e < this.path.length; e++) this.path[e].shouldResetTransform = !0;
			this.root === this && (this.nodes = new Pc());
		}
		addEventListener(e, t) {
			return this.eventHandlers.has(e) || this.eventHandlers.set(e, new ot()), this.eventHandlers.get(e).add(t);
		}
		notifyListeners(e, ...t) {
			this.eventHandlers.get(e)?.notify(...t);
		}
		hasListeners(e) {
			return this.eventHandlers.has(e);
		}
		mount(t) {
			if (this.instance) return;
			this.isSVG = Uo(t) && !Ms(t), this.instance = t;
			let { layoutId: n, layout: r, visualElement: i } = this.options;
			if (i && !i.current && i.mount(t), this.root.nodes.add(this), this.parent?.children.add(this), this.root.hasTreeAnimated && (r || n) && (this.isLayoutDirty = !0), e) {
				let n, r = 0, i = () => this.root.updateBlockedByResize = !1;
				P.read(() => {
					r = window.innerWidth;
				}), e(t, () => {
					let e = window.innerWidth;
					e !== r && (r = e, this.root.updateBlockedByResize = !0, n?.(), n = As(i, 250), Fc.hasAnimatedSinceResize && (Fc.hasAnimatedSinceResize = !1, this.nodes.forEach(tl)));
				});
			}
			n && this.root.registerSharedNode(n, this), this.addLayoutListener();
		}
		addLayoutListener() {
			let { layoutId: e, layout: t, visualElement: n, animate: r } = this.options;
			this.instance && !this.hasLayoutListener && r !== !1 && n && (e || t) && (this.hasLayoutListener = !0, this.addEventListener("didUpdate", ({ delta: e, hasLayoutChanged: t, hasRelativeLayoutChanged: r, layout: i }) => {
				if (this.isAnimationBlocked) {
					this.target = void 0, this.relativeTarget = void 0;
					return;
				}
				let a = this.options.transition || n.getDefaultTransition() || ul, { onLayoutAnimationStart: o, onLayoutAnimationComplete: s } = n.getProps(), c = !this.targetLayout || !wc(this.targetLayout, i), l = !t && r;
				if (this.options.layoutRoot || this.resumeFrom || l || t && (c || !this.currentAnimation)) {
					this.resumeFrom && (this.resumingFrom = this.resumeFrom, this.resumingFrom.resumingFrom = void 0);
					let t = {
						...ro(a, "layout"),
						onPlay: o,
						onComplete: s
					};
					(n.shouldReduceMotion || this.options.layoutRoot) && (t.delay = 0, t.type = !1), this.startAnimation(t), this.setAnimationOrigin(e, l, t.path);
				} else t || tl(this), this.isLead() && this.options.onExitComplete?.();
				this.targetLayout = i;
			}));
		}
		unmount() {
			this.options.layoutId && this.willUpdate(), this.root.nodes.remove(this), this.getStack()?.remove(this), this.parent?.children.delete(this), this.instance = void 0, this.eventHandlers.clear(), this.hasLayoutListener = !1, Yn(this.updateProjection);
		}
		blockUpdate() {
			this.updateManuallyBlocked = !0;
		}
		unblockUpdate() {
			this.updateManuallyBlocked = !1;
		}
		isUpdateBlocked() {
			return this.updateManuallyBlocked || this.updateBlockedByResize;
		}
		startUpdate() {
			this.isUpdateBlocked() || (this.isUpdating = !0, this.nodes?.forEach(il), this.animationId++);
		}
		getTransformTemplate() {
			let { visualElement: e } = this.options;
			return e && e.getProps().transformTemplate;
		}
		willUpdate(e = !0) {
			if (this.root.hasTreeAnimated = !0, this.root.isUpdateBlocked()) {
				this.options.onExitComplete?.();
				return;
			}
			if (window.MotionCancelOptimisedAnimation && !this.hasCheckedOptimisedAppear && Vc(this), !this.root.isUpdating && this.root.startUpdate(), this.isLayoutDirty) return;
			Bc(this), this.isLayoutDirty = !0;
			for (let e = 0; e < this.path.length; e++) {
				let t = this.path[e];
				t.shouldResetTransform = !0, Bc(t), (typeof t.latestValues.x == "string" || typeof t.latestValues.y == "string") && (t.isLayoutDirty = !0), t.updateScroll("snapshot"), t.options.layoutRoot && t.willUpdate(!1), t.isAnimationBlocked && (t.dragSnapshot ||= t.measure(), this.dragAncestor = t);
			}
			let { layoutId: t, layout: n } = this.options;
			if (t === void 0 && !n) return;
			let r = this.getTransformTemplate();
			this.prevTransformTemplateValue = r ? r(this.latestValues, "") : void 0, this.updateSnapshot(), e && this.notifyListeners("willUpdate");
		}
		update() {
			if (this.updateScheduled = !1, this.isUpdateBlocked()) {
				let e = this.updateBlockedByResize;
				this.unblockUpdate(), this.updateBlockedByResize = !1, this.clearAllSnapshots(), e && this.nodes.forEach(Yc), this.nodes.forEach(Jc);
				return;
			}
			if (this.animationId <= this.animationCommitId) {
				this.nodes.forEach(Xc);
				return;
			}
			this.animationCommitId = this.animationId, this.isUpdating ? (this.isUpdating = !1, this.nodes.forEach(Qc), this.nodes.forEach($c), this.nodes.forEach(el), this.nodes.forEach(Uc), this.nodes.forEach(Wc)) : this.nodes.forEach(Xc), this.clearAllSnapshots();
			let e = A.now();
			kt.delta = Ze(0, 1e3 / 60, e - kt.timestamp), kt.timestamp = e, kt.isProcessing = !0, Xn.update.process(kt), Xn.preRender.process(kt), Xn.render.process(kt), kt.isProcessing = !1;
		}
		didUpdate() {
			this.updateScheduled || (this.updateScheduled = !0, Ts.read(this.scheduleUpdate));
		}
		clearAllSnapshots() {
			this.nodes.forEach(qc), this.sharedNodes.forEach((e, t) => e.members.length ? e.removeLeadSnapshot() : this.sharedNodes.delete(t));
		}
		scheduleUpdateProjection() {
			this.projectionUpdateScheduled || (this.projectionUpdateScheduled = !0, P.preRender(this.updateProjection, !1, !0));
		}
		scheduleCheckAfterUnmount() {
			P.postRender(() => {
				this.isLayoutDirty ? this.root.didUpdate() : this.root.checkUpdateFailed();
			});
		}
		updateSnapshot() {
			if (!this.snapshot && this.instance && (this.snapshot = this.measure(), this.snapshot && !Zs(this.snapshot.measuredBox.x) && !Zs(this.snapshot.measuredBox.y) && (this.snapshot = void 0), this.snapshot)) {
				let { visualElement: e } = this.options, t = this.currentAnimation?.state === "running", n = t && this.animationEdges;
				t && this.relativeTarget && (this.snapshot.relativeVelocity = this.relativeVelocity?.slice() || []);
				let r = n && this.motionValue?.getVelocity() || 0, i = [
					0,
					1,
					2,
					3,
					4,
					5
				].map((t) => (t < 4 ? n && (this.edgeValues ? this.edgeVelocity(t) : -n[t] * r / 1e3) : e?.getValue(t < 5 ? "x" : "y")?.getVelocity()) || 0);
				i.some(Boolean) && (this.snapshot.velocity = i);
			}
		}
		updateLayout() {
			if (!this.instance || (this.updateScroll(), !(this.options.alwaysMeasureLayout && this.isLead()) && !this.isLayoutDirty)) return;
			if (this.resumeFrom && !this.resumeFrom.instance) for (let e = 0; e < this.path.length; e++) this.path[e].updateScroll();
			let e = this.layout;
			this.layout = this.measure(!1), this.layoutCorrected ||= vc(), this.isLayoutDirty = !1, this.projectionDelta = void 0, this.notifyListeners("measure", this.layout.layoutBox);
			let { visualElement: t } = this.options;
			t?.notify("LayoutMeasure", this.layout.layoutBox, e?.layoutBox);
		}
		updateScroll(e = "measure") {
			let { scroll: t, instance: i } = this, { animationId: a } = this.root;
			if (this.options.layoutScroll && i && !(t && t.animationId === a && t.phase === e)) {
				let o = r(i);
				this.scroll = {
					animationId: a,
					phase: e,
					isRoot: o,
					offset: n(i),
					wasRoot: t ? t.isRoot : o
				};
			}
		}
		resetTransform() {
			if (!i) return;
			let e = this.isLayoutDirty || this.shouldResetTransform || this.options.alwaysMeasureLayout;
			e && Bc(this);
			let t = this.projectionDelta && !bc(this.projectionDelta), n = this.getTransformTemplate(), r = n ? n(this.latestValues, "") : void 0, a = r !== this.prevTransformTemplateValue;
			e && this.instance && (t || ss(this.latestValues) || a) && (i(this.instance, r), this.shouldResetTransform = !1, this.scheduleRender());
		}
		measure(e = !0) {
			let t = this.measurePageBox(), n = this.removeElementScroll(t);
			return e && (n = this.removeTransform(n)), mc(n), {
				animationId: this.root.animationId,
				measuredBox: t,
				layoutBox: n,
				latestValues: {},
				source: this.id
			};
		}
		measurePageBox() {
			let { visualElement: e } = this.options;
			if (!e) return vc();
			let t = e.measureViewportBox();
			if (!(this.scroll?.wasRoot || this.path.some(pl))) {
				let { scroll: e } = this.root;
				e && (vs(t.x, e.offset.x), vs(t.y, e.offset.y));
			}
			return t;
		}
		removeElementScroll(e) {
			let t = vc();
			if (Gs(t, e), this.scroll?.wasRoot) return t;
			for (let n = 0; n < this.path.length; n++) {
				let r = this.path[n], { scroll: i, options: a } = r;
				r !== this.root && i && a.layoutScroll && (i.wasRoot && Gs(t, e), vs(t.x, i.offset.x), vs(t.y, i.offset.y));
			}
			return t;
		}
		applyTransform(e, t = !1, n, r, i = 0) {
			let a = n || vc();
			Gs(a, e);
			for (let e = i; e < this.path.length; e++) {
				let n = this.path[e];
				!t && n.options.layoutScroll && n.scroll && n !== n.root && (vs(a.x, -n.scroll.offset.x), vs(a.y, -n.scroll.offset.y)), ss(n.latestValues) && xs(a, n.latestValues, n.layout?.layoutBox);
			}
			return !r && ss(this.latestValues) && xs(a, this.latestValues, this.layout?.layoutBox), a;
		}
		removeTransform(e) {
			let t = vc();
			Gs(t, e);
			for (let e = 0; e < this.path.length; e++) {
				let n = this.path[e];
				if (!ss(n.latestValues)) continue;
				let r;
				n.instance && (as(n.latestValues) && n.updateSnapshot(), r = vc(), Gs(r, n.measurePageBox())), uc(t, n.latestValues, n.snapshot?.layoutBox, r);
			}
			return ss(this.latestValues) && uc(t, this.latestValues), t;
		}
		setTargetDelta(e) {
			this.targetDelta = e, this.root.scheduleUpdateProjection(), this.isProjectionDirty = !0;
		}
		setOptions(e) {
			this.options = {
				...this.options,
				...e,
				crossfade: e.crossfade === void 0 || e.crossfade
			}, this.addLayoutListener();
		}
		clearMeasurements() {
			this.scroll = void 0, this.layout = void 0, this.snapshot = void 0, this.prevTransformTemplateValue = void 0, this.targetDelta = void 0, this.target = void 0, this.isLayoutDirty = !1;
		}
		forceRelativeParentToResolveTarget() {
			this.relativeParent && this.relativeParent.resolvedRelativeTargetAt !== kt.timestamp && this.relativeParent.resolveTargetDelta(!0);
		}
		resolveTargetDelta(e = !1) {
			let t = this.getLead();
			this.isProjectionDirty ||= t.isProjectionDirty, this.isTransformDirty ||= t.isTransformDirty, this.isSharedProjectionDirty ||= t.isSharedProjectionDirty;
			let n = !!this.resumingFrom || this !== t;
			if (!(e || n && this.isSharedProjectionDirty || this.isProjectionDirty || this.parent?.isProjectionDirty || this.attemptToResolveRelativeTarget || this.root.updateBlockedByResize)) return;
			let { layout: r, layoutId: i } = this.options;
			if (!this.layout || !(r || i)) return;
			this.resolvedRelativeTargetAt = kt.timestamp;
			let a = this.getClosestProjectingParent();
			!this.targetDelta && !this.relativeTarget && (this.options.layoutAnchor !== !1 && a && a.layout ? this.createRelativeTarget(a, this.layout.layoutBox, a.layout.layoutBox) : this.removeRelativeTarget()), (this.relativeTarget || this.targetDelta) && (this.target || (this.target = vc(), this.targetWithTransforms = vc()), this.relativeTarget && this.relativeTargetOrigin && this.relativeParent && this.relativeParent.target ? (this.forceRelativeParentToResolveTarget(), nc(this.target, this.relativeTarget, this.relativeParent.target, this.options.layoutAnchor || void 0)) : this.targetDelta ? (this.resumingFrom ? this.applyTransform(this.layout.layoutBox, !1, this.target, !0) : Gs(this.target, this.layout.layoutBox), ms(this.target, this.targetDelta)) : Gs(this.target, this.layout.layoutBox), this.attemptToResolveRelativeTarget && (this.attemptToResolveRelativeTarget = !1, this.options.layoutAnchor !== !1 && a && (!a.resumingFrom == !this.resumingFrom || a.options.layoutRoot && !a.resumingFrom) && !a.options.layoutScroll && a.target && this.animationProgress !== 1 ? this.createRelativeTarget(a, this.target, a.target) : this.relativeParent = this.relativeTarget = void 0), ks.countProjection?.(1));
		}
		getClosestProjectingParent() {
			if (!(!this.parent || as(this.parent.latestValues) || ls(this.parent.latestValues))) return this.parent.isProjecting() ? this.parent : this.parent.getClosestProjectingParent();
		}
		isProjecting() {
			return !!((this.relativeTarget || this.targetDelta || this.options.layoutRoot) && this.layout);
		}
		createRelativeTarget(e, t, n) {
			this.relativeParent = e, this.forceRelativeParentToResolveTarget(), this.relativeTarget = vc(), this.relativeTargetOrigin = vc(), ic(this.relativeTargetOrigin, t, n, this.options.layoutAnchor || void 0), Gs(this.relativeTarget, this.relativeTargetOrigin);
		}
		removeRelativeTarget() {
			this.relativeParent = this.relativeTarget = void 0;
		}
		calcProjection() {
			let e = this.getLead(), t = !!this.resumingFrom || this !== e, n = !0;
			if ((this.isProjectionDirty || this.parent?.isProjectionDirty) && (n = !1), t && (this.isSharedProjectionDirty || this.isTransformDirty) && (n = !1), this.resolvedRelativeTargetAt === kt.timestamp && (n = !1), n) return;
			let { layout: r, layoutId: i } = this.options;
			if (this.isTreeAnimating = !!(this.parent?.isTreeAnimating || this.currentAnimation || this.pendingAnimation), this.isTreeAnimating || (this.targetDelta = this.relativeTarget = void 0), !this.layout || !(r || i)) return;
			Gs(this.layoutCorrected, this.layout.layoutBox);
			let a = this.treeScale.x, o = this.treeScale.y;
			_s(this.layoutCorrected, this.treeScale, this.path, t && (e.relativeTarget && !e.relativeParent.resumingFrom ? e.relativeParent : !0)), e.layout && !e.target && (this.treeScale.x !== 1 || this.treeScale.y !== 1) && (e.target = e.layout.layoutBox, e.targetWithTransforms = vc());
			let { target: s } = e;
			s ? (!this.projectionDelta || !this.prevProjectionDelta ? this.createProjectionDeltas() : (Ks(this.prevProjectionDelta.x, this.projectionDelta.x), Ks(this.prevProjectionDelta.y, this.projectionDelta.y)), ec(this.projectionDelta, this.layoutCorrected, s, this.latestValues), this.treeScale.x === a && this.treeScale.y === o && Ec(this.projectionDelta.x, this.prevProjectionDelta.x) && Ec(this.projectionDelta.y, this.prevProjectionDelta.y) || (this.hasProjected = !0, this.scheduleRender(), this.notifyListeners("projectionUpdate", s)), ks.countProjection?.(2)) : this.prevProjectionDelta && (this.createProjectionDeltas(), this.scheduleRender());
		}
		hide() {
			this.isVisible = !1;
		}
		show() {
			this.isVisible = !0;
		}
		scheduleRender(e = !0) {
			this.options.visualElement?.scheduleRender(), e && this.getStack()?.scheduleRender(), this.resumingFrom && !this.resumingFrom.instance && (this.resumingFrom = void 0);
		}
		createProjectionDeltas() {
			this.prevProjectionDelta = gc(), this.projectionDelta = gc(), this.projectionDeltaWithTransform = gc();
		}
		setAnimationOrigin(e, t = !1, n) {
			let r = this.snapshot, i = r ? r.latestValues : {}, a = { ...this.latestValues }, o = gc();
			this.relativeParent && this.relativeParent.options.layoutRoot || (this.relativeTarget = this.relativeTargetOrigin = void 0), this.attemptToResolveRelativeTarget = !t;
			let s = vc(), c = r?.source !== this.layout?.source, l = this.getStack(), u = !l || l.members.length <= 1, d = !(!c || u || this.options.crossfade !== !0 || this.path.some(ll));
			this.animationProgress = 0;
			let f, p = n?.interpolateProjection(e), m = this.layout?.layoutBox, h = m && [
				m.x.min,
				m.x.max,
				m.y.min,
				m.y.max
			].map((t, n) => {
				let { translate: r, scale: i, originPoint: a } = e[n < 2 ? "x" : "y"];
				return (t - a) * (i - 1) + r;
			});
			h?.every(isFinite) || (h = void 0), this.animationEdges = h, this.edgeValues = this.startVelocity = this.impulse = this.relativeVelocity = this.relativeStart = void 0;
			let g = r?.velocity, _ = r?.relativeVelocity || g;
			if (_?.slice(0, 4).some(Boolean) && this.getClosestProjectingParent() && (this.relativeStart = _), g && h) {
				let t = g.slice(0, 4).map((e, t) => e + (c ? g[4 + (t >> 1)] : 0));
				t.some(Boolean) && (this.startVelocity = p ? Hs(e.x.translate, e.y.translate, {
					x: (t[0] + t[1]) / 2,
					y: (t[2] + t[3]) / 2
				}) : t);
			}
			this.mixTargetDelta = (t) => {
				let n = t / 1e3, r = p?.(n), l = this.edgeValues;
				for (let t = 0; t < 2; t++) {
					let r = t ? "y" : "x";
					l ? al(o[r], e[r], this.layout.layoutBox[r], l[t * 2], l[t * 2 + 1]) : ol(o[r], e[r], n);
				}
				if (r && (o.x.translate = r.x, o.y.translate = r.y), this.setTargetDelta(o), this.relativeTarget && this.relativeTargetOrigin && this.layout && this.relativeParent && this.relativeParent.layout) {
					ic(s, this.layout.layoutBox, this.relativeParent.layout.layoutBox, this.options.layoutAnchor || void 0);
					let e = this.relativeTargetOrigin, t = s;
					if (cl(this.relativeTarget, e, t, n), this.isSpringLayout) {
						let e = this.relativeTarget, t = this.impulse || 0, n = this.relativeStart, r = A.now(), i = (r - this.relativeTime) / 1e3;
						this.relativeTime = r;
						let a = this.relativeVelocity ||= [
							0,
							0,
							0,
							0
						];
						for (let r = 0; r < 4; r++) {
							let o = r < 2 ? "x" : "y", s = r & 1 ? "max" : "min";
							n && (e[o][s] += n[r] * t), f && i > 0 && (a[r] = (e[o][s] - f[o][s]) / i);
						}
					}
					f && Sc(this.relativeTarget, f) && (this.isProjectionDirty = !1), f ||= vc(), Gs(f, this.relativeTarget);
				}
				c && (this.animationValues = a, Ls(a, i, this.latestValues, n, d, u)), r?.rotate !== void 0 && (this.animationValues ||= a, this.animationValues.pathRotation = r.rotate), this.root.scheduleUpdateProjection(), this.scheduleRender(), this.animationProgress = n;
			}, this.mixTargetDelta(this.options.layoutRoot ? 1e3 : 0);
		}
		startAnimation(e) {
			this.notifyListeners("animationStart");
			let t = this.isSpringLayout = e.type === "spring";
			this.currentAnimation?.stop(), this.resumingFrom?.currentAnimation?.stop(), this.resumingFrom && (this.resumingFrom.edgeValues = void 0), this.pendingAnimation &&= (Yn(this.pendingAnimation), void 0), this.pendingAnimation = P.update(() => {
				Fc.hasAnimatedSinceResize = !0, this.motionValue ||= to(0), this.motionValue.jump(0, !1);
				let n = this.startVelocity;
				this.startVelocity = void 0;
				let r = e, i = 0;
				if (t) {
					if (e.mass === "auto") {
						let t = this.layout?.layoutBox;
						r = Us(e, t && Math.sqrt(Zs(t.x) * Zs(t.y)));
					}
					let t = this.relativeStart;
					if ((n || t) && !e.repeat) {
						if (typeof n == "number") i = n;
						else {
							let e = n && this.animationEdges;
							r = {
								...r,
								type: (r) => {
									let i = [r.velocity, ...n || []].map((t, n) => Er({
										...r,
										keyframes: n ? [e[n - 1], 0] : r.keyframes,
										velocity: t
									})), a = i.length;
									t && i.push(Er({
										...r,
										keyframes: [0, 0],
										velocity: 1e3,
										restDelta: .5,
										restSpeed: 5
									}));
									let o = 0, s = [], c = {
										calculatedDuration: null,
										next: (t) => {
											o = t;
											let n = i[0].next(t), r = n.done;
											for (let e = 1; e < i.length; e++) {
												let { value: n, done: o } = i[e].next(t);
												e < a ? s[e - 1] = n : this.impulse = n / 1e3, r &&= o;
											}
											return e && (this.edgeValues = s), n.done = r, n;
										}
									};
									return c.calculatedDuration = er(c), c.next(0), this.edgeVelocity = (e) => i[e + 1].velocity(o), c;
								}
							};
						}
					}
				}
				let a = Ds(this.motionValue, [0, 1e3], {
					...r,
					velocity: i,
					isSync: !0,
					onUpdate: (t) => {
						this.mixTargetDelta(t), e.onUpdate && e.onUpdate(t);
					},
					onComplete: () => {
						e.onComplete && e.onComplete(), this.completeAnimation();
					}
				});
				this.currentAnimation = a, Gr(this.currentAnimation, this), this.resumingFrom && (this.resumingFrom.currentAnimation = this.currentAnimation), this.pendingAnimation = void 0;
			});
		}
		completeAnimation() {
			this.resumingFrom && (this.resumingFrom.currentAnimation = void 0, this.resumingFrom.preserveOpacity = void 0);
			let e = this.getStack();
			e && e.exitAnimationComplete(), this.resumingFrom = this.currentAnimation = this.animationValues = this.edgeValues = this.edgeVelocity = this.impulse = void 0, this.notifyListeners("animationComplete");
		}
		finishAnimation() {
			this.currentAnimation && (this.edgeValues = this.impulse = void 0, this.mixTargetDelta?.(Lc), this.currentAnimation.stop()), this.completeAnimation();
		}
		applyTransformsToTarget() {
			let e = this.getLead(), { targetWithTransforms: t, layout: n, latestValues: r } = e, { target: i } = e;
			if (t && i && n) {
				if (this !== e && this.layout && n && fl(this.options.animationType, this.layout.layoutBox, n.layoutBox)) {
					let { layoutBox: e } = this.layout, t = i;
					i = this.target || vc(), dl(i.x, t.x, e.x), dl(i.y, t.y, e.y);
				}
				Gs(t, i), xs(t, r), ec(this.projectionDeltaWithTransform, this.layoutCorrected, t, r);
			}
		}
		registerSharedNode(e, t) {
			this.sharedNodes.has(e) || this.sharedNodes.set(e, new Dc()), this.sharedNodes.get(e).add(t);
			let n = t.options.initialPromotionConfig;
			t.promote({
				transition: n?.transition,
				preserveFollowOpacity: n?.shouldPreserveFollowOpacity ? n.shouldPreserveFollowOpacity(t) : void 0
			});
		}
		isLead() {
			let e = this.getStack();
			return !e || e.lead === this;
		}
		getLead() {
			let { layoutId: e } = this.options;
			return e && this.getStack()?.lead || this;
		}
		getPrevLead() {
			let { layoutId: e } = this.options;
			return e ? this.getStack()?.prevLead : void 0;
		}
		getStack() {
			let { layoutId: e } = this.options;
			if (e) return this.root.sharedNodes.get(e);
		}
		promote({ needsReset: e, transition: t, preserveFollowOpacity: n } = {}) {
			this.getStack()?.promote(this, n), e && (this.projectionDelta = void 0, this.needsReset = !0), t && this.setOptions({ transition: t });
		}
		relegate() {
			return this.getStack()?.relegate(this) || !1;
		}
		resetSkewAndRotation() {
			let { visualElement: e } = this.options;
			if (!e) return;
			let { latestValues: t } = e;
			if (!cs(t)) return;
			let n = {};
			for (let t = 0; t < Ic.length; t++) zc(Ic[t], e, n, this.animationValues);
			for (let t = 0; t < os.length; t++) zc(os[t], e, n, this.animationValues);
			e.render();
			for (let t in n) e.setStaticValue(t, n[t]), this.animationValues && (this.animationValues[t] = n[t]);
			e.scheduleRender();
		}
		applyProjectionStyles(e, t) {
			if (!this.instance || this.isSVG) return;
			let n = this.getLead();
			if (!this.isVisible && n !== this) {
				e.visibility = "hidden";
				return;
			}
			let r = this.getTransformTemplate();
			if (this.needsReset) {
				this.needsReset = !1, e.visibility = "", e.opacity = "", e.pointerEvents = Ns(t?.pointerEvents) || "", e.transform = r ? r(this.latestValues, "") : "none";
				return;
			}
			if (!this.projectionDelta || !this.layout || !n.target) {
				(this.options.layoutId || this.needsShow) && (this.needsShow = !1, e.visibility = "", e.opacity = this.latestValues.opacity === void 0 ? 1 : this.latestValues.opacity, e.pointerEvents = Ns(t?.pointerEvents) || ""), this.hasProjected && !ss(this.latestValues) && (e.transform = r ? r({}, "") : "none", this.hasProjected = !1);
				return;
			}
			e.visibility = "";
			let i = n.animationValues || n.latestValues;
			this.applyTransformsToTarget();
			let a = jc(this.projectionDeltaWithTransform, this.treeScale, i);
			r && (a = r(i, a)), e.transform = a;
			let { x: o, y: s } = this.projectionDelta;
			e.transformOrigin = `${o.origin * 100}% ${s.origin * 100}% 0`, e.opacity = n.animationValues ? n === this ? i.opacity ?? this.latestValues.opacity ?? 1 : this.preserveOpacity ? this.latestValues.opacity : i.opacityExit : n === this ? i.opacity === void 0 ? "" : i.opacity : i.opacityExit === void 0 ? 0 : i.opacityExit;
			for (let t in Os) {
				if (i[t] === void 0) continue;
				let { correct: r, applyTo: o, isCSSVariable: s } = Os[t], c = a === "none" ? i[t] : r(i[t], n);
				if (o) {
					let t = o.length;
					for (let n = 0; n < t; n++) e[o[n]] = c;
				} else s ? this.options.visualElement.renderState.vars[t] = c : e[t] = c;
			}
			this.options.layoutId && (e.pointerEvents = n === this ? Ns(t?.pointerEvents) || "" : "none");
		}
		clearSnapshot() {
			this.resumeFrom = this.snapshot = this.dragSnapshot = this.dragAncestor = void 0;
		}
		resetTree() {
			this.root.nodes.forEach((e) => e.currentAnimation?.stop()), this.root.nodes.forEach(Jc), this.root.sharedNodes.clear();
		}
	};
}
function Uc(e) {
	e.updateLayout(), Zc(e);
}
function Wc(e) {
	let t = e.resumeFrom?.snapshot || e.snapshot;
	if (e.isLead() && e.layout && t && e.hasListeners("didUpdate")) {
		let { layoutBox: n, measuredBox: r } = e.layout, { animationType: i } = e.options, a = t.source !== e.layout.source, o = (r, a) => {
			if (i === "size") Mc((e) => {
				let t = Zs(r[e]);
				r[e].min = a[e].min, r[e].max = r[e].min + t;
			});
			else if (i === "x" || i === "y") {
				let e = i === "x" ? "y" : "x";
				Ws(r[e], a[e]);
			} else fl(i, t.layoutBox, n) && Mc((t) => {
				let n = Zs(a[t]);
				r[t].max = r[t].min + n, e.relativeTarget && !e.currentAnimation && (e.isProjectionDirty = !0, e.relativeTarget[t].max = e.relativeTarget[t].min + n);
			});
		}, s = a ? t.measuredBox : t.layoutBox;
		o(s, n);
		let c = gc();
		ec(c, n, t.layoutBox);
		let l = gc();
		ec(l, a ? e.applyTransform(r, !0) : n, s);
		let u = !bc(c), d = !1, f = e.getClosestProjectingParent();
		if ((!a || f?.options.layoutRoot && e.resumeFrom?.path.includes(f)) && f && !f.resumeFrom) {
			let { snapshot: r, layout: i } = f;
			if (r && i) {
				let s = e.options.layoutAnchor || void 0, c = vc();
				ic(c, a ? e.resumeFrom.applyTransform(t.layoutBox, !0, void 0, !0, f.depth + 1) : t.layoutBox, r.layoutBox, s);
				let l = vc();
				ic(l, n, i.layoutBox, s), a && o(c, l), wc(c, l) || (d = !0), f.options.layoutRoot && (e.relativeTarget = l, e.relativeTargetOrigin = c, e.relativeParent = f);
			}
		}
		e.notifyListeners("didUpdate", {
			layout: n,
			snapshot: t,
			delta: l,
			layoutDelta: c,
			hasLayoutChanged: u,
			hasRelativeLayoutChanged: d
		});
	} else e.isLead() && e.options.onExitComplete?.();
	e.options.transition = void 0;
}
function Gc(e) {
	ks.countProjection?.(0), e.parent && (e.isProjecting() || (e.isProjectionDirty = e.parent.isProjectionDirty), e.isSharedProjectionDirty ||= !!(e.isProjectionDirty || e.parent.isProjectionDirty || e.parent.isSharedProjectionDirty), e.isTransformDirty ||= e.parent.isTransformDirty);
}
function Kc(e) {
	e.isProjectionDirty = e.isSharedProjectionDirty = e.isTransformDirty = !1;
}
function qc(e) {
	e.clearSnapshot();
}
function Jc(e) {
	e.clearMeasurements();
}
function Yc(e) {
	e.isLayoutDirty = !0, e.updateLayout();
}
function Xc(e) {
	e.isLayoutDirty = !1;
}
function Zc(e) {
	let { snapshot: t, dragAncestor: n } = e, r = n?.isAnimationBlocked && n.layout;
	if (!t || !r || e.resumeFrom || e.isAnimationBlocked) return;
	let i = n.dragSnapshot;
	Mc((e) => vs(t.layoutBox[e], r.layoutBox[e].min - i.layoutBox[e].min));
}
function Qc(e) {
	e.isAnimationBlocked && e.layout && !e.isLayoutDirty && (e.snapshot = e.dragSnapshot || e.layout, e.isLayoutDirty = !0);
}
function $c(e) {
	e.relativeTarget && e.relativeParent?.isLayoutDirty && (e.currentAnimation ? e.isLayoutDirty = !0 : (e.targetDelta = void 0, e.removeRelativeTarget()));
}
function el(e) {
	let { visualElement: t } = e.options;
	t?.getProps().onBeforeLayoutMeasure && t.notify("BeforeLayoutMeasure"), e.resetTransform();
}
function tl(e) {
	e.finishAnimation(), e.targetDelta = e.relativeTarget = e.target = void 0, e.isProjectionDirty = !0;
}
function nl(e) {
	e.resolveTargetDelta();
}
function rl(e) {
	e.calcProjection();
}
function il(e) {
	e.resetSkewAndRotation();
}
function al(e, t, n, r, i) {
	let a = n.max - n.min, o = a ? Math.max(0, (a + i - r) / a) : 1, s = e.originPoint = t.originPoint;
	e.origin = t.origin, e.scale = o, e.translate = n.min + r - (s + (n.min - s) * o);
}
function ol(e, t, n) {
	e.translate = N(t.translate, 0, n), e.scale = N(t.scale, 1, n), e.origin = t.origin, e.originPoint = t.originPoint;
}
function sl(e, t, n, r) {
	e.min = N(t.min, n.min, r), e.max = N(t.max, n.max, r);
}
function cl(e, t, n, r) {
	sl(e.x, t.x, n.x, r), sl(e.y, t.y, n.y, r);
}
function ll(e) {
	return e.animationValues?.opacityExit !== void 0;
}
var ul = {
	duration: .45,
	ease: [
		.4,
		0,
		.1,
		1
	]
};
function dl(e, t, n) {
	e.max = Zs(n) + (e.min = t.min);
}
function fl(e, t, n) {
	return e === "position" || e === "preserve-aspect" && !Qs(Tc(t), Tc(n), .2);
}
function pl(e) {
	return e !== e.root && e.scroll?.wasRoot;
}
// node_modules/motion-dom/dist/es/events/add-dom-event.mjs
function ml(e, t, n, r = { passive: !0 }) {
	return e.addEventListener(t, n, r), () => e.removeEventListener(t, n, r);
}
// node_modules/motion-dom/dist/es/projection/node/DocumentProjectionNode.mjs
var hl = /* @__PURE__ */ z({
	attachResizeListener: (e, t) => ml(e, "resize", t),
	measureScroll: ws,
	checkIsScrollRoot: () => !0
}), gl = { current: void 0 }, _l = /* @__PURE__ */ z({
	measureScroll: (e) => ({
		x: e.scrollLeft,
		y: e.scrollTop
	}),
	defaultParent: () => {
		if (!gl.current) {
			let e = new hl({});
			e.mount(window), e.setOptions({ layoutScroll: !0 }), gl.current = e;
		}
		return gl.current;
	},
	resetTransform: (e, t) => {
		e.style.transform = t === void 0 ? "none" : t;
	},
	checkIsScrollRoot: (e) => window.getComputedStyle(e).position === "fixed"
}), vl = /* @__PURE__ */ new WeakMap();
// node_modules/motion-dom/dist/es/render/utils/is-animation-controls.mjs
function yl(e) {
	return typeof e == "object" && !!e && typeof e.start == "function";
}
// node_modules/motion-dom/dist/es/render/utils/is-variant-label.mjs
function bl(e) {
	return typeof e == "string" || Array.isArray(e);
}
// node_modules/motion-dom/dist/es/render/utils/variant-props.mjs
var xl = [
	"animate",
	"whileInView",
	"whileFocus",
	"whileHover",
	"whileTap",
	"whileDrag",
	"whilePinch",
	"exit"
], Sl = /* @__PURE__ */ ["initial"].concat(xl);
// node_modules/motion-dom/dist/es/render/utils/is-controlling-variants.mjs
function Cl(e) {
	if (yl(e.animate)) return !0;
	for (let t = 0; t < Sl.length; t++) if (bl(e[Sl[t]])) return !0;
	return !1;
}
function wl(e) {
	return !!(Cl(e) || e.variants);
}
// node_modules/motion-dom/dist/es/render/utils/motion-values.mjs
function Tl(e, t, n) {
	for (let r in t) {
		let i = t[r], a = n[r];
		if (Co(i)) e.addValue(r, i);
		else if (Co(a)) e.addValue(r, to(i, { owner: e }));
		else if (a !== i) {
			if (e.hasValue(r)) {
				let t = e.getValue(r);
				t.liveStyle === !0 ? t.jump(i) : t.hasAnimated || t.set(i);
			} else {
				let t = e.getStaticValue(r);
				e.addValue(r, to(t === void 0 ? i : t, { owner: e }));
			}
		}
	}
	for (let r in n) t[r] === void 0 && e.removeValue(r);
	return t;
}
// node_modules/motion-dom/dist/es/render/utils/reduced-motion/state.mjs
var El = { current: null }, Dl = { current: !1 }, Ol = typeof window < "u";
function kl() {
	if (Dl.current = !0, Ol) {
		if (window.matchMedia) {
			let e = window.matchMedia("(prefers-reduced-motion)"), t = () => El.current = e.matches;
			e.addEventListener("change", t), t();
		} else El.current = !1;
	}
}
// node_modules/motion-dom/dist/es/render/VisualElement.mjs
var Al = [
	"AnimationStart",
	"AnimationComplete",
	"Update",
	"BeforeLayoutMeasure",
	"LayoutMeasure",
	"LayoutAnimationStart",
	"LayoutAnimationComplete"
], jl = {};
function Ml(e) {
	jl = e;
}
function Nl() {
	return jl;
}
var Pl = class {
	scrapeMotionValuesFromProps(e, t, n) {
		return {};
	}
	constructor({ parent: e, props: t, presenceContext: n, reducedMotionConfig: r, skipAnimations: i, blockInitialAnimation: a, visualState: o }, s = {}) {
		this.current = null, this.children = /* @__PURE__ */ new Set(), this.isVariantNode = !1, this.isControllingVariants = !1, this.shouldReduceMotion = null, this.shouldSkipAnimations = !1, this.values = /* @__PURE__ */ new Map(), this.KeyframeResolver = Bi, this.features = {}, this.valueSubscriptions = /* @__PURE__ */ new Map(), this.prevMotionValues = {}, this.hasBeenMounted = !1, this.events = {}, this.propEventSubscriptions = {}, this.notifyUpdate = () => this.notify("Update", this.latestValues), this.render = () => {
			this.current && (this.triggerBuild(), this.renderInstance(this.current, this.renderState, this.props.style, this.projection));
		}, this.renderScheduledAt = 0, this.scheduleRender = () => {
			let e = A.now();
			this.renderScheduledAt < e && (this.renderScheduledAt = e, P.render(this.render, !1, !0));
		};
		let { latestValues: c, renderState: l } = o;
		this.latestValues = c, this.baseTarget = { ...c }, this.initialValues = t.initial ? { ...c } : {}, this.renderState = l, this.parent = e, this.props = t, this.presenceContext = n, this.depth = e ? e.depth + 1 : 0, this.reducedMotionConfig = r, this.skipAnimationsConfig = i, this.options = s, this.blockInitialAnimation = !!a, this.isControllingVariants = Cl(t), this.isVariantNode = wl(t), this.isVariantNode && (this.variantChildren = /* @__PURE__ */ new Set()), this.manuallyAnimateOnMount = !!(e && e.current);
		let { willChange: u, ...d } = this.scrapeMotionValuesFromProps(t, {}, this);
		for (let e in d) {
			let t = d[e];
			c[e] !== void 0 && Co(t) && t.set(c[e]);
		}
	}
	mount(e) {
		let t = this.presenceContext;
		if (this.hasBeenMounted && t?.isPresent !== !1 && !t?.keepValuesOnRemount) for (let e in this.initialValues) this.values.get(e)?.jump(this.initialValues[e]), this.latestValues[e] = this.initialValues[e];
		if (this.current = e, vl.set(e, this), this.projection?.instance || this.projection?.mount(e), this.isVariantNode && !this.isControllingVariants) {
			let e = this;
			do
				e = e.props.inherit !== !1 && e.parent;
			while (e && !e.isVariantNode);
			if (e) {
				let { variantChildren: t } = e;
				t.add(this), this.removeFromVariantTree = () => t.delete(this);
			}
		}
		this.values.forEach((e, t) => this.bindToMotionValue(t, e)), this.reducedMotionConfig === "never" ? this.shouldReduceMotion = !1 : this.reducedMotionConfig === "always" ? this.shouldReduceMotion = !0 : (Dl.current || kl(), this.shouldReduceMotion = El.current), this.shouldSkipAnimations = this.skipAnimationsConfig ?? !1, this.parent?.addChild(this), this.update(this.props, this.presenceContext), this.hasBeenMounted = !0;
	}
	unmount() {
		this.projection?.unmount(), Yn(this.notifyUpdate), Yn(this.render), this.valueSubscriptions.forEach((e) => e()), this.valueSubscriptions.clear(), this.removeFromVariantTree?.(), this.parent?.removeChild(this);
		for (let e in this.events) this.events[e].clear();
		for (let e in this.features) {
			let t = this.features[e];
			t && (t.unmount(), t.isMounted = !1);
		}
		this.current = null;
	}
	addChild(e) {
		this.children.add(e), (this.enteringChildren ||= /* @__PURE__ */ new Set()).add(e);
	}
	removeChild(e) {
		this.children.delete(e), this.enteringChildren?.delete(e);
	}
	bindToMotionValue(e, t) {
		if (this.valueSubscriptions.get(e)?.(), t.accelerate && ca.has(e) && this.current instanceof HTMLElement) {
			let { factory: n, keyframes: r, times: i, ease: a, duration: o } = t.accelerate, s = new $i({
				element: this.current,
				name: e,
				keyframes: r,
				times: i,
				ease: a,
				duration: /* @__PURE__ */ st(o)
			}), c = n(s);
			this.valueSubscriptions.set(e, () => {
				c(), s.cancel();
			});
			return;
		}
		let n = wi.has(e);
		n && this.onBindTransform && this.onBindTransform();
		let r = t.on("change", (t) => {
			this.latestValues[e] = t, this.props.onUpdate && P.preRender(this.notifyUpdate), n && (this.projection && (this.projection.isTransformDirty = !0), Sa.get(this.current)?.check()), this.scheduleRender();
		}), i;
		typeof window < "u" && window.MotionCheckAppearSync && (i = window.MotionCheckAppearSync(this, e, t)), this.valueSubscriptions.set(e, () => {
			r(), i?.();
		});
	}
	sortNodePosition(e) {
		return !this.current || !e.current || !this.sortInstanceNodePosition || this.type !== e.type ? 0 : this.sortInstanceNodePosition(this.current, e.current);
	}
	updateFeatures() {
		let e = "animation";
		for (e in jl) {
			let t = jl[e];
			if (!t) continue;
			let { isEnabled: n, Feature: r } = t;
			if (!this.features[e] && r && n(this.props) && (this.features[e] = new r(this)), this.features[e]) {
				let t = this.features[e];
				t.isMounted ? t.update() : (t.mount(), t.isMounted = !0);
			}
		}
	}
	triggerBuild() {
		this.build(this.renderState, this.latestValues, this.props);
	}
	measureViewportBox() {
		return this.current ? this.measureInstanceViewportBox(this.current, this.props) : vc();
	}
	getStaticValue(e) {
		return this.latestValues[e];
	}
	setStaticValue(e, t) {
		this.latestValues[e] = t;
	}
	update(e, t) {
		let { transformTemplate: n, onUpdate: r } = this.props;
		(e.transformTemplate || n) && this.scheduleRender(), (e.transformTemplate && !n || e.onUpdate && !r) && Sa.get(this.current)?.demote(), this.prevProps = this.props, this.props = e, this.prevPresenceContext = this.presenceContext, this.presenceContext = t;
		for (let t = 0; t < Al.length; t++) {
			let n = Al[t];
			this.propEventSubscriptions[n]?.(), delete this.propEventSubscriptions[n];
			let r = e["on" + n];
			r && (this.propEventSubscriptions[n] = this.on(n, r));
		}
		this.prevMotionValues = Tl(this, this.scrapeMotionValuesFromProps(e, this.prevProps || {}, this), this.prevMotionValues), this.handleChildMotionValue?.();
	}
	getProps() {
		return this.props;
	}
	getVariant(e) {
		return this.props.variants?.[e];
	}
	getDefaultTransition() {
		return this.props.transition;
	}
	getTransformPagePoint() {
		return this.props.transformPagePoint;
	}
	addValue(e, t) {
		let n = this.values.get(e);
		if (t !== n) {
			n && this.removeValue(e), this.bindToMotionValue(e, t), this.values.set(e, t);
			let r = t.get();
			r !== void 0 && (this.latestValues[e] = r);
		}
	}
	removeValue(e) {
		this.values.delete(e), this.valueSubscriptions.get(e)?.(), this.valueSubscriptions.delete(e), delete this.latestValues[e], this.removeValueFromRenderState(e, this.renderState);
	}
	hasValue(e) {
		return this.values.has(e);
	}
	getValue(e, t) {
		let n = this.props.values?.[e];
		return n || (n = this.values.get(e), n === void 0 && t !== void 0 && (n = to(t ?? this.getDefaultValue?.(e), { owner: this }), this.addValue(e, n)), n);
	}
	readValue(e, t) {
		let n = this.latestValues[e] !== void 0 || !this.current ? this.latestValues[e] : this.getBaseTargetFromProps(this.props, e) ?? this.readValueFromInstance(this.current, e, this.options);
		return n != null && (typeof n == "string" && ($e(n) || tt(n)) ? n = parseFloat(n) : typeof n != "number" && !Tn.test(n) && Tn.test(t) && (n = ui(e, t)), this.setBaseTarget(e, Co(n) ? n.get() : n)), Co(n) ? n.get() : n;
	}
	setBaseTarget(e, t) {
		this.baseTarget[e] = t;
	}
	on(e, t) {
		return (this.events[e] || (this.events[e] = new ot())).add(t);
	}
	notify(e, ...t) {
		this.events[e]?.notify(...t);
	}
	scheduleRenderMicrotask() {
		Ts.render(this.render);
	}
}, Fl = class extends Pl {
	constructor() {
		super(...arguments), this.KeyframeResolver = Bo;
	}
	sortInstanceNodePosition(e, t) {
		return e.compareDocumentPosition(t) & 2 ? 1 : -1;
	}
	getBaseTargetFromProps(e, t) {
		let n = e.style;
		return n ? n[t] : void 0;
	}
	removeValueFromRenderState(e, { vars: t, style: n }) {
		delete t[e], delete n[e];
	}
	handleChildMotionValue() {
		this.childSubscription && (this.childSubscription(), delete this.childSubscription);
		let { children: e } = this.props;
		Co(e) && (this.childSubscription = e.on("change", (e) => {
			this.current && (this.current.textContent = `${e}`);
		}));
	}
};
// node_modules/motion-dom/dist/es/render/html/utils/render.mjs
function Il(e, { style: t, vars: n }, r, i) {
	let a = e.style, o;
	for (o in t) a[o] = t[o];
	for (o in i?.applyProjectionStyles(a, r), n) a.setProperty(o, n[o]);
}
// node_modules/motion-dom/dist/es/render/utils/is-forced-motion-value.mjs
function Ll(e, { layout: t, layoutId: n }) {
	return wi.has(e) || e.startsWith("origin") || (t || n !== void 0) && (!!Os[e] || e === "opacity");
}
// node_modules/motion-dom/dist/es/render/html/utils/scrape-motion-values.mjs
function Rl(e, t, n) {
	let r = e.style, i = t?.style, a = {};
	if (!r) return a;
	for (let t in r) (Co(r[t]) || i && Co(i[t]) || Ll(t, e) || n?.getValue(t)?.liveStyle !== void 0) && (a[t] = r[t]);
	return a;
}
// node_modules/motion-dom/dist/es/render/html/HTMLVisualElement.mjs
function zl(e) {
	return window.getComputedStyle(e);
}
var Bl = class extends Fl {
	constructor() {
		super(...arguments), this.type = "html", this.renderInstance = Il;
	}
	mount(e) {
		super.mount(e);
	}
	readValueFromInstance(e, t) {
		if (wi.has(t)) return this.projection?.isProjecting ? bi(t) : Si(e, t);
		{
			let n = zl(e), r = (Pt(t) ? n.getPropertyValue(t) : n[t]) || 0;
			return typeof r == "string" ? r.trim() : r;
		}
	}
	measureInstanceViewportBox(e, { transformPagePoint: t }) {
		return Ss(e, t);
	}
	build(e, t, n) {
		Yo(e, t, n.transformTemplate);
	}
	scrapeMotionValuesFromProps(e, t, n) {
		return Rl(e, t, n);
	}
}, Vl = (e) => e.pointerType === "mouse" ? typeof e.button != "number" || e.button <= 0 : e.isPrimary !== !1;
// node_modules/motion-dom/dist/es/events/event-info.mjs
function Hl(e) {
	return { point: {
		x: e.pageX,
		y: e.pageY
	} };
}
var Ul = (e) => (t) => Vl(t) && e(t, Hl(t));
// node_modules/motion-dom/dist/es/events/add-pointer-event.mjs
function Wl(e, t, n, r) {
	return ml(e, t, Ul(n), r);
}
// node_modules/motion-dom/dist/es/resize/handle-element.mjs
var B = /* @__PURE__ */ new WeakMap(), V, H = (e, t, n) => (r, i) => i && i[0] ? i[0][e + "Size"] : Uo(r) && "getBBox" in r ? r.getBBox()[t] : r[n], U = /*@__PURE__*/ H("inline", "width", "offsetWidth"), W = /*@__PURE__*/ H("block", "height", "offsetHeight");
function Gl({ target: e, borderBoxSize: t }) {
	B.get(e)?.forEach((n) => {
		n(e, {
			get width() {
				return U(e, t);
			},
			get height() {
				return W(e, t);
			}
		});
	});
}
function Kl(e) {
	e.forEach(Gl);
}
function ql() {
	typeof ResizeObserver < "u" && (V = new ResizeObserver(Kl));
}
function Jl(e, t) {
	V || ql();
	let n = qo(e);
	return n.forEach((e) => {
		let n = B.get(e);
		n || (n = /* @__PURE__ */ new Set(), B.set(e, n)), n.add(t), V?.observe(e);
	}), () => {
		n.forEach((e) => {
			let n = B.get(e);
			n?.delete(t), n?.size || V?.unobserve(e);
		});
	};
}
// node_modules/motion-dom/dist/es/resize/handle-window.mjs
var Yl = /* @__PURE__ */ new Set(), G;
function Xl() {
	G = () => {
		let e = {
			get width() {
				return window.innerWidth;
			},
			get height() {
				return window.innerHeight;
			}
		};
		Yl.forEach((t) => t(e));
	}, window.addEventListener("resize", G);
}
function Zl(e) {
	return Yl.add(e), G || Xl(), () => {
		Yl.delete(e), !Yl.size && typeof G == "function" && (window.removeEventListener("resize", G), G = void 0);
	};
}
// node_modules/motion-dom/dist/es/resize/index.mjs
function Ql(e, t) {
	return Go(typeof e == "function" ? Zl(e) : Jl(e, t));
}
// node_modules/motion-dom/dist/es/utils/distance.mjs
var $l = (e, t) => Math.abs(e - t);
function eu(e, t) {
	let n = $l(e.x, t.x), r = $l(e.y, t.y);
	return Math.sqrt(n ** 2 + r ** 2);
}
// node_modules/motion-dom/dist/es/gestures/pan/PanSession.mjs
var tu = /*#__PURE__*/ new Set(["auto", "scroll"]), nu = class {
	constructor(e, t, { transformPagePoint: n, contextWindow: r = window, dragSnapToOrigin: i = !1, distanceThreshold: a = 3, element: o, immediate: s } = {}) {
		if (this.startEvent = null, this.lastMoveEvent = null, this.lastMoveEventInfo = null, this.lastRawMoveEventInfo = null, this.handlers = {}, this.contextWindow = window, this.scrollPositions = /* @__PURE__ */ new Map(), this.onElementScroll = (e) => {
			this.handleScroll(e.target);
		}, this.onWindowScroll = () => {
			this.handleScroll(window);
		}, this.updatePoint = () => {
			if (!(this.lastMoveEvent && this.lastMoveEventInfo)) return;
			this.hasPendingMove = !1, this.lastRawMoveEventInfo && (this.lastMoveEventInfo = iu(this.lastRawMoveEventInfo, this.transformPagePoint));
			let e = ou(this.lastMoveEventInfo, this.history), t = this.startEvent !== null, n = eu(e.offset, {
				x: 0,
				y: 0
			}) >= this.distanceThreshold;
			if (!t && !n) return;
			let { point: r } = e;
			this.history.push({
				...r,
				timestamp: A.now()
			});
			let { onStart: i, onMove: a } = this.handlers;
			t || (i?.(this.lastMoveEvent, e), this.startEvent = this.lastMoveEvent), a?.(this.lastMoveEvent, e);
		}, this.handlePointerMove = (e, t) => {
			this.handleScroll(window), this.lastMoveEvent = e, this.lastRawMoveEventInfo = t, this.lastMoveEventInfo = iu(t, this.transformPagePoint), this.hasPendingMove = !0, P.update(this.updatePoint, !0);
		}, this.handlePointerUp = (e, t) => {
			this.hasPendingMove && this.updatePoint(), this.end();
			let { onEnd: n, onSessionEnd: r, resumeAnimation: i } = this.handlers;
			if ((this.dragSnapToOrigin || !this.startEvent) && i?.(), !(this.lastMoveEvent && this.lastMoveEventInfo)) return;
			let a = ou(e.type === "pointercancel" ? this.lastMoveEventInfo : iu(t, this.transformPagePoint), this.history);
			this.startEvent && n?.(e, a), r?.(e, a);
		}, !Vl(e)) return;
		this.dragSnapToOrigin = i, this.handlers = t, this.transformPagePoint = n, this.distanceThreshold = s ? 0 : a, this.contextWindow = r || window;
		let c = Hl(e), l = iu(c, this.transformPagePoint), { point: u } = l;
		this.history = [{
			...u,
			timestamp: A.now()
		}];
		let { onSessionStart: d } = t;
		d && d(e, ou(l, this.history));
		let f = {
			passive: !0,
			capture: !0
		};
		this.removeListeners = it(Wl(this.contextWindow, "pointermove", this.handlePointerMove, f), Wl(this.contextWindow, "pointerup", this.handlePointerUp, f), Wl(this.contextWindow, "pointercancel", this.handlePointerUp, f)), o && this.startScrollTracking(o), s && (this.handlePointerMove(e, c), this.updatePoint());
	}
	startScrollTracking(e) {
		let t = e.parentElement;
		for (; t;) {
			let e = getComputedStyle(t);
			(tu.has(e.overflowX) || tu.has(e.overflowY)) && this.scrollPositions.set(t, ru(t)), t = t.parentElement;
		}
		this.scrollPositions.set(window, ru(window)), this.removeScrollListeners = it(ml(window, "scroll", this.onElementScroll, { capture: !0 }), ml(window, "scroll", this.onWindowScroll, {}));
	}
	handleScroll(e) {
		let t = this.scrollPositions.get(e);
		if (!t) return;
		let n = e === window, r = ru(e), i = {
			x: r.x - t.x,
			y: r.y - t.y
		};
		(i.x !== 0 || i.y !== 0) && (n ? this.lastMoveEventInfo && (this.lastMoveEventInfo.point.x += i.x, this.lastMoveEventInfo.point.y += i.y) : this.history.length > 0 && (this.history[0].x -= i.x, this.history[0].y -= i.y), this.scrollPositions.set(e, r), P.update(this.updatePoint, !0));
	}
	updateHandlers(e) {
		this.handlers = e;
	}
	end() {
		this.removeListeners?.(), this.removeScrollListeners?.(), this.scrollPositions.clear(), Yn(this.updatePoint);
	}
}, ru = (e) => e === window ? {
	x: window.scrollX,
	y: window.scrollY
} : {
	x: e.scrollLeft,
	y: e.scrollTop
};
function iu(e, t) {
	return t ? { point: t(e.point) } : e;
}
function au(e, t) {
	return {
		x: e.x - t.x,
		y: e.y - t.y
	};
}
function ou({ point: e }, t) {
	return {
		point: e,
		delta: au(e, cu(t)),
		offset: au(e, su(t)),
		velocity: lu(t, .1)
	};
}
function su(e) {
	return e[0];
}
function cu(e) {
	return e[e.length - 1];
}
function lu(e, t) {
	if (e.length < 2) return {
		x: 0,
		y: 0
	};
	let n = e.length - 1, r = null, i = cu(e);
	for (; n >= 0 && (r = e[n], !(i.timestamp - r.timestamp > /* @__PURE__ */ st(t)));) n--;
	if (!r) return {
		x: 0,
		y: 0
	};
	r === e[0] && e.length > 2 && i.timestamp - r.timestamp > /* @__PURE__ */ st(t) * 2 && (r = e[1]);
	let a = /* @__PURE__ */ ct(i.timestamp - r.timestamp);
	if (a === 0) return {
		x: 0,
		y: 0
	};
	let o = {
		x: (i.x - r.x) / a,
		y: (i.y - r.y) / a
	};
	return o.x === Infinity && (o.x = 0), o.y === Infinity && (o.y = 0), o;
}
// node_modules/motion-dom/dist/es/gestures/press/utils/is-keyboard-accessible.mjs
var uu = /* @__PURE__ */ new Set([
	"BUTTON",
	"INPUT",
	"SELECT",
	"TEXTAREA",
	"A"
]);
function du(e) {
	return uu.has(e.tagName) || e.isContentEditable === !0;
}
var fu = /* @__PURE__ */ new Set([
	"INPUT",
	"SELECT",
	"TEXTAREA"
]);
function pu(e) {
	return fu.has(e.tagName) || e.isContentEditable === !0;
}
// node_modules/motion-dom/dist/es/gestures/drag/state/is-active.mjs
var mu = {
	x: !1,
	y: !1
};
function hu() {
	return mu.x || mu.y;
}
// node_modules/motion-dom/dist/es/gestures/drag/state/set-active.mjs
function gu(e) {
	return e === "x" || e === "y" ? mu[e] ? null : (mu[e] = !0, () => {
		mu[e] = !1;
	}) : mu.x || mu.y ? null : (mu.x = mu.y = !0, () => {
		mu.x = mu.y = !1;
	});
}
// node_modules/motion-dom/dist/es/gestures/drag/utils/constraints.mjs
function _u(e, { min: t, max: n }, r) {
	return t !== void 0 && e < t ? e = r ? N(t, e, r.min) : Math.max(e, t) : n !== void 0 && e > n && (e = r ? N(n, e, r.max) : Math.min(e, n)), e;
}
function vu(e, t, n) {
	return {
		min: t === void 0 ? void 0 : e.min + t,
		max: n === void 0 ? void 0 : e.max + n - (e.max - e.min)
	};
}
function yu(e, { top: t, left: n, bottom: r, right: i }) {
	return {
		x: vu(e.x, n, i),
		y: vu(e.y, t, r)
	};
}
function bu(e, t) {
	let n = t.min - e.min, r = t.max - e.max;
	return t.max - t.min < e.max - e.min && ([n, r] = [r, n]), {
		min: n,
		max: r
	};
}
function xu(e, t) {
	return {
		x: bu(e.x, t.x),
		y: bu(e.y, t.y)
	};
}
function Su(e, t) {
	let n = .5, r = Zs(e), i = Zs(t);
	return i > r ? n = /* @__PURE__ */ at(t.min, t.max - r, e.min) : r > i && (n = /* @__PURE__ */ at(e.min, e.max - i, t.min)), Ze(0, 1, n);
}
function Cu(e, t) {
	let n = {};
	return t.min !== void 0 && (n.min = t.min - e.min), t.max !== void 0 && (n.max = t.max - e.min), n;
}
var wu = .35;
function Tu(e = wu) {
	return e === !1 ? e = 0 : e === !0 && (e = wu), {
		x: Eu(e, "left", "right"),
		y: Eu(e, "top", "bottom")
	};
}
function Eu(e, t, n) {
	return {
		min: Du(e, t),
		max: Du(e, n)
	};
}
function Du(e, t) {
	return typeof e == "number" ? e : e[t] || 0;
}
// node_modules/motion-dom/dist/es/gestures/drag/VisualElementDragControls.mjs
function Ou(e) {
	let t = "";
	for (let n of e.path) {
		n.scroll = void 0, n.updateScroll();
		let { scroll: r } = n;
		n !== e.root && r && (t += r.offset.x + "," + r.offset.y + ",");
	}
	return t;
}
var ku = /* @__PURE__ */ new WeakMap(), Au = class {
	constructor(e, t = () => e.getProps()) {
		this.openDragLock = null, this.isDragging = !1, this.currentDirection = null, this.originPoint = {
			x: 0,
			y: 0
		}, this.constraints = !1, this.hasMutatedConstraints = !1, this.elastic = vc(), this.latestPointerEvent = null, this.latestPanInfo = null, this.visualElement = e, this.readProps = t;
	}
	start(e, t = {}) {
		if (this.visualElement.presenceContext?.isPresent === !1) return;
		let n = (e) => {
			t.snapToCursor && this.snapToCursor(e), this.stopAnimation();
		}, r = (e, t) => {
			let { drag: n, dragConstraints: r, dragPropagation: i, onDragStart: a } = this.getProps();
			if (n && !i && (this.openDragLock?.(), this.openDragLock = gu(n), !this.openDragLock)) return;
			this.latestPointerEvent = e, this.latestPanInfo = t, this.isDragging = !0, this.currentDirection = null, this.resolveConstraints();
			let { projection: o } = this.visualElement;
			o && (o.isAnimationBlocked = !0, o.target = void 0), Mc((e) => {
				let t = this.getAxisMotionValue(e).get() || 0;
				if (It(t) && (t = ho(t, this.visualElement.current) || 0), j.test(t)) t = parseFloat(t);
				else if (tn.test(t)) {
					let n = o?.layout?.layoutBox[e];
					n && (t = Zs(n) * (parseFloat(t) / 100));
				}
				this.originPoint[e] = t;
			}), this.point = typeof r == "function" && r(this), a && P.update(() => a(e, t), !1, !0), To(this.visualElement, "transform"), this.visualElement.animationState?.setActive("whileDrag", !0);
		}, i = (e, t) => {
			this.latestPointerEvent = e, this.latestPanInfo = t;
			let { dragPropagation: n, dragDirectionLock: r, onDirectionLock: i, onDrag: a } = this.getProps();
			if (!n && !this.openDragLock) return;
			let { offset: o } = t;
			if (r && this.currentDirection === null) {
				if (this.currentDirection = Iu(o), this.currentDirection === null) return;
				i && i(this.currentDirection);
			}
			this.updateAxis("x", o), this.updateAxis("y", o), this.point && this.point.move(), this.visualElement.render(), a && P.update(() => a(e, t), !1, !0);
		}, a = (e, t) => {
			this.latestPointerEvent = e, this.latestPanInfo = t, this.stop(e, t), this.latestPointerEvent = null, this.latestPanInfo = null;
		}, o = () => {
			let { dragSnapToOrigin: e } = this.getProps();
			(e || this.constraints || this.point) && this.startAnimation({
				x: 0,
				y: 0
			});
		}, { dragSnapToOrigin: s } = this.getProps();
		this.panSession = new nu(e, {
			onSessionStart: n,
			onStart: r,
			onMove: i,
			onSessionEnd: a,
			resumeAnimation: o
		}, {
			...t,
			transformPagePoint: this.visualElement.getTransformPagePoint(),
			dragSnapToOrigin: s,
			contextWindow: this.visualElement.current?.ownerDocument.defaultView,
			element: this.visualElement.current
		});
	}
	stop(e, t, n) {
		let r = e || this.latestPointerEvent, i = t || this.latestPanInfo, a = this.isDragging;
		if (this.cancel(), !a || !i || !r) return;
		let { velocity: o } = i;
		this.startAnimation(o, n);
		let { onDragEnd: s } = this.getProps();
		s && P.postRender(() => s(r, i));
	}
	cancel() {
		this.isDragging = !1;
		let { projection: e, animationState: t } = this.visualElement;
		e && (e.isAnimationBlocked = !1), this.endPanSession(), !this.getProps().dragPropagation && this.openDragLock && (this.openDragLock(), this.openDragLock = null), t?.setActive("whileDrag", !1);
	}
	endPanSession() {
		this.panSession?.end(), this.panSession = void 0;
	}
	updateAxis(e, t) {
		let { drag: n } = this.readProps();
		if (!t || !Fu(e, n, this.currentDirection)) return;
		let r = this.getAxisMotionValue(e), i = this.originPoint[e] + t[e], a = this.constraints && this.constraints[e];
		a && (i = _u(i, a, this.elastic[e])), this.point ? this.point[e] = i : r.set(i);
	}
	resolveConstraints() {
		let { dragConstraints: e, dragElastic: t } = this.getProps(), { projection: n } = this.visualElement, r = n && (n.layout || n.measure(!1)), i = this.constraints;
		ju(e) ? this.constraints && this.scroll === Ou(n) || (this.constraints = this.resolveRefConstraints()) : this.constraints = e && r && typeof e == "object" ? yu(r.layoutBox, e) : !1, this.elastic = Tu(t), i !== this.constraints && !ju(e) && r && this.constraints && !this.hasMutatedConstraints && Mc((e) => {
			this.constraints !== !1 && this.getAxisMotionValue(e) && (this.constraints[e] = Cu(r.layoutBox[e], this.constraints[e]));
		});
	}
	resolveRefConstraints() {
		let { dragConstraints: e, onMeasureDragConstraints: t } = this.getProps();
		if (!ju(e)) return !1;
		let n = Mu(e), { projection: r } = this.visualElement;
		if (!r || !r.layout) return !1;
		this.scroll = Ou(r);
		let i = Cs(n, r.root, this.visualElement.getTransformPagePoint()), a = xu(r.layout.layoutBox, r.removeElementScroll(i));
		if (t) {
			let e = t(ns(a));
			this.hasMutatedConstraints = !!e, e && (a = ts(e));
		}
		return a;
	}
	startAnimation(e, t) {
		let { drag: n, dragMomentum: r, dragElastic: i, dragTransition: a, dragSnapToOrigin: o, onDragTransitionEnd: s } = this.getProps(), c = {
			bounceStiffness: i ? 200 : 1e6,
			bounceDamping: i ? 40 : 1e7,
			timeConstant: 750,
			restDelta: 1,
			restSpeed: 10,
			...a
		}, l = (i) => r && !(this.point && o) && Fu(i, t || n, this.currentDirection) ? e[i] : 0;
		if (this.point && !o) return this.point.release({
			x: l("x"),
			y: l("y")
		}, c).then(s);
		let u = this.constraints || {}, d = Mc((e) => {
			if (!Fu(e, t || n, this.currentDirection)) return;
			let r = u[e] || {};
			(o === !0 || o === e) && (r = {
				min: 0,
				max: 0
			});
			let i = {
				type: "inertia",
				velocity: l(e),
				...c,
				...r
			};
			return this.startAxisValueAnimation(e, i);
		});
		return Promise.all(d).then(s);
	}
	startAxisValueAnimation(e, t) {
		let n = this.getAxisMotionValue(e);
		return To(this.visualElement, e), n.start(fo(e, n, 0, t, this.visualElement, !1));
	}
	stopAnimation() {
		Mc((e) => this.getAxisMotionValue(e).stop());
	}
	getAxisMotionValue(e) {
		let t = `_drag${e.toUpperCase()}`;
		return this.readProps()[t] || this.visualElement.getValue(e, this.visualElement.latestValues[e] ?? 0);
	}
	snapToCursor({ clientX: e, clientY: t }) {
		let { drag: n } = this.getProps(), r = {
			x: e,
			y: t
		}, i = this.visualElement.getTransformPagePoint()?.(r) || r, a = this.visualElement.measureViewportBox();
		Mc((e) => {
			if (!Fu(e, n, this.currentDirection)) return;
			let t = this.getAxisMotionValue(e), { min: r, max: o } = a[e];
			t.set((t.get() || 0) + i[e] - N(r, o, .5));
		});
	}
	scalePositionWithinConstraints() {
		if (!this.visualElement.current) return;
		let { drag: e, dragConstraints: t } = this.getProps(), { projection: n } = this.visualElement;
		if (!ju(t) || !n || !this.constraints) return;
		this.stopAnimation();
		let r = this.constraints, i = {
			x: 0,
			y: 0
		};
		Mc((e) => {
			let t = this.getAxisMotionValue(e).get();
			i[e] = Su({
				min: t,
				max: t
			}, r[e]);
		});
		let { transformTemplate: a } = this.visualElement.getProps();
		this.visualElement.current.style.transform = a ? a({}, "") : "none", n.root?.updateScroll(), n.updateLayout(), this.constraints = !1, this.resolveConstraints(), Mc((t) => {
			let n = this.getAxisMotionValue(t);
			if (!Fu(t, e, null) || !n.get()) return;
			let { min: r, max: a } = this.constraints[t];
			n.set(N(r, a, i[t]));
		}), this.visualElement.render();
	}
	addListeners() {
		if (!this.visualElement.current) return;
		ku.set(this.visualElement, this);
		let e = this.visualElement.current, t = Wl(e, "pointerdown", (t) => {
			let { drag: n, dragListener: r = !0 } = this.getProps(), i = t.target, a = i !== e && pu(i);
			n && r && !a && this.start(t);
		}), n, r = () => {
			let { dragConstraints: t } = this.getProps(), r = ju(t) && Mu(t);
			r && (this.constraints = this.resolveRefConstraints(), n ||= Pu(e, r, () => this.scalePositionWithinConstraints()));
		}, { projection: i } = this.visualElement, a = i.addEventListener("measure", r);
		i.layout || (i.root?.updateScroll(), i.updateLayout()), P.read(r);
		let o = ml(window, "resize", () => this.scalePositionWithinConstraints()), s = i.addEventListener("didUpdate", (({ delta: e, hasLayoutChanged: t }) => {
			this.isDragging && t && (Mc((t) => {
				if (!Fu(t, this.getProps().drag, this.currentDirection)) return;
				let n = this.getAxisMotionValue(t);
				this.originPoint[t] += e[t].translate, n.set(n.get() + e[t].translate);
			}), this.visualElement.render());
		}));
		return () => {
			o(), t(), a(), s(), n?.();
		};
	}
	getProps() {
		let e = this.readProps(), { dragElastic: t = wu, dragMomentum: n = !0 } = e;
		return {
			...e,
			dragElastic: t,
			dragMomentum: n
		};
	}
};
function ju(e) {
	return !!e && typeof e == "object" && ("current" in e || "nodeType" in e);
}
var Mu = (e) => "current" in e ? e.current : e;
function Nu(e) {
	let t = !0;
	return () => {
		t ? t = !1 : e();
	};
}
function Pu(e, t, n) {
	let r = Ql(e, Nu(n)), i = Ql(t, Nu(n));
	return () => {
		r(), i();
	};
}
function Fu(e, t, n) {
	return (t === !0 || t === e) && (n === null || n === e);
}
function Iu(e, t = 10) {
	let n = null;
	return Math.abs(e.y) > t ? n = "y" : Math.abs(e.x) > t && (n = "x"), n;
}
// node_modules/motion-dom/dist/es/gestures/utils/setup.mjs
function Lu(e, t) {
	let n = qo(e), r = new AbortController();
	return [
		n,
		{
			passive: !0,
			...t,
			signal: r.signal
		},
		Go(() => r.abort())
	];
}
// node_modules/motion-dom/dist/es/gestures/hover.mjs
function Ru(e) {
	return !(e.pointerType === "touch" || hu());
}
function zu(e, t, n = {}) {
	t = Ko(t);
	let [r, i, a] = Lu(e, n);
	return r.forEach((e) => {
		let n = !1, r = !1, a, o = () => {
			e.removeEventListener("pointerleave", u);
		}, s = (e) => {
			a &&= (a(e), void 0), o();
		}, c = (e) => {
			n = !1, window.removeEventListener("pointerup", c), window.removeEventListener("pointercancel", c), r && (r = !1, s(e));
		}, l = () => {
			n = !0, window.addEventListener("pointerup", c, i), window.addEventListener("pointercancel", c, i);
		}, u = (e) => {
			e.pointerType !== "touch" && (n ? r = !0 : s(e));
		};
		e.addEventListener("pointerenter", (n) => {
			if (!Ru(n)) return;
			r = !1;
			let o = t(e, n);
			typeof o == "function" && (a = o, e.addEventListener("pointerleave", u, i));
		}, i), e.addEventListener("pointerdown", l, i);
	}), a;
}
// node_modules/motion-dom/dist/es/gestures/utils/is-node-or-child.mjs
var Bu = (e, t) => t ? e === t || Bu(e, t.parentElement) : !1, Vu = /* @__PURE__ */ new WeakSet();
// node_modules/motion-dom/dist/es/gestures/press/utils/keyboard.mjs
function Hu(e) {
	return (t) => {
		t.key === "Enter" && e(t);
	};
}
function Uu(e, t) {
	e.dispatchEvent(new PointerEvent("pointer" + t, {
		isPrimary: !0,
		bubbles: !0
	}));
}
var Wu = (e, t) => {
	let n = !1, r = Hu(() => {
		n || Vu.has(e) || (n = !0, Uu(e, "down"));
	}), i = Hu(() => {
		n && (n = !1, Uu(e, "up"));
	});
	e.addEventListener("keydown", r, t), e.addEventListener("keyup", i, t), e.addEventListener("blur", () => {
		e.removeEventListener("keydown", r), e.removeEventListener("keyup", i), n && Uu(e, "cancel");
	}, {
		...t,
		once: !0
	});
};
// node_modules/motion-dom/dist/es/gestures/press/index.mjs
function Gu(e) {
	return Vl(e) && !hu();
}
var Ku = /* @__PURE__ */ new WeakSet(), qu = 100, Ju = 8, Yu = (e, t, n) => Math.hypot(e.clientX - t.clientX, e.clientY - t.clientY) > n, K = (e) => e.preventDefault();
function Xu(e, t, n = {}) {
	t = Ko(t);
	let [r, i, a] = Lu(e, n), o = /* @__PURE__ */ new WeakMap(), s = (e) => {
		let r = e.currentTarget;
		if (!Gu(e) || Ku.has(e)) return;
		n.stopPropagation && Ku.add(e);
		let { count: a = 1, countTimeout: s = .3, hold: c = 0, repeat: l } = n, u = A.now(), d = /* @__PURE__ */ st(c), f = /* @__PURE__ */ st(s), p = o.get(r);
		p?.expire(Yu(p.event, e, qu)) ? p = void 0 : p && (Yn(p.expire), o.delete(r));
		let m = p ? p.count + 1 : 1, h = m >= a, g = h && (c || l), _ = !c, v = 0, y;
		if (Vu.add(r), p) y = p.handlers;
		else {
			let n = t(r, e);
			y = typeof n == "function" ? { onComplete: n } : n || {};
		}
		h && _ && y.onActive?.();
		let b = /* @__PURE__ */ st(l), x = d || b, S = u + x, C = !0, w = () => {
			if (i.signal.aborted) return Yn(w);
			let e = Math.min(1 - (S - A.now()) / x, 1);
			C && e < 1 && (e = 0), C = !1, y.onHold?.(e), e < 1 || (_ ? y.onRepeat?.(++v) : (_ = !0, y.onActive?.()), l ? (C = !0, S += x = b) : Yn(w));
		}, ee = {
			...i,
			capture: !0
		}, T = (t, n) => {
			if (Vl(t)) {
				if (window.removeEventListener("pointerup", te, ee), window.removeEventListener("pointercancel", ne, ee), window.removeEventListener("pointermove", re, ee), r.removeEventListener("contextmenu", K), Yn(w), Vu.delete(r), hu() && (n = !1), n && !h) {
					let n = A.now(), a = (e) => {
						let s = i.signal.aborted;
						if (s || e === !0 || A.now() - n > f) return Yn(a), o.delete(r), s || y.onComplete?.(t, { success: !1 }), !0;
					};
					o.set(r, {
						count: m,
						event: e,
						handlers: y,
						expire: a
					}), P.update(a, !0);
				} else y.onComplete?.(t, { success: n && _ });
			}
		}, te = (e) => {
			T(e, r === window || r === document || n.useGlobalTarget || Bu(r, e.target));
		}, ne = (e) => {
			T(e, !1);
		}, re = (t) => {
			Vl(t) && ((l || !_) && Yu(e, t, Ju) || a > 1 && hu()) && ne(t);
		};
		window.addEventListener("pointerup", te, ee), window.addEventListener("pointercancel", ne, ee), (g || a > 1) && window.addEventListener("pointermove", re, ee), g && (P.update(w, !0), r.addEventListener("contextmenu", K, {
			...i,
			passive: !1
		}));
	};
	return r.forEach((e) => {
		(n.useGlobalTarget ? window : e).addEventListener("pointerdown", s, i), Ho(e) && (e.addEventListener("focus", () => Wu(e, i), i), !du(e) && !e.hasAttribute("tabindex") && (e.tabIndex = 0));
	}), a;
}
// node_modules/motion-dom/dist/es/render/Feature.mjs
var Zu = class {
	constructor(e) {
		this.isMounted = !1, this.node = e;
	}
	update() {}
}, Qu = /* @__PURE__ */ new Set([
	"baseFrequency",
	"diffuseConstant",
	"kernelMatrix",
	"kernelUnitLength",
	"keySplines",
	"keyTimes",
	"limitingConeAngle",
	"markerHeight",
	"markerWidth",
	"numOctaves",
	"targetX",
	"targetY",
	"surfaceScale",
	"specularConstant",
	"specularExponent",
	"stdDeviation",
	"tableValues",
	"viewBox",
	"gradientTransform",
	"pathLength",
	"startOffset",
	"textLength",
	"lengthAdjust"
]), $u = (e) => typeof e == "string" && e.toLowerCase() === "svg";
// node_modules/motion-dom/dist/es/render/svg/utils/render.mjs
function ed(e, t, n, r) {
	Il(e, t, void 0, r);
	for (let n in t.attrs) e.setAttribute(Qu.has(n) ? n : Jo(n), t.attrs[n]);
}
// node_modules/motion-dom/dist/es/render/svg/utils/scrape-motion-values.mjs
function td(e, t, n) {
	let r = Rl(e, t, n);
	for (let n in e) if (n !== "children" && (Co(e[n]) || Co(t[n]))) {
		let t = Ci.indexOf(n) === -1 ? n : "attr" + n.charAt(0).toUpperCase() + n.substring(1);
		r[t] = e[n];
	}
	return r;
}
// node_modules/motion-dom/dist/es/render/svg/SVGVisualElement.mjs
var nd = class extends Fl {
	constructor() {
		super(...arguments), this.type = "svg", this.isSVGTag = !1, this.measureInstanceViewportBox = vc;
	}
	getBaseTargetFromProps(e, t) {
		return wi.has(t) ? super.getBaseTargetFromProps(e, t) ?? bi(t) : e[t];
	}
	getDefaultValue(e) {
		return wi.has(e) ? this.latestValues[e] ?? bi(e) : void 0;
	}
	readValueFromInstance(e, t) {
		if (wi.has(t)) {
			let e = ai(t);
			return e && e.default || 0;
		}
		if ($o.includes(t)) {
			let n = getComputedStyle(e)[t];
			if (typeof n == "string" && n) return n.trim();
		}
		return t = Qu.has(t) ? t : Jo(t), e.getAttribute(t);
	}
	scrapeMotionValuesFromProps(e, t, n) {
		return td(e, t, n);
	}
	build(e, t, n) {
		es(e, t, this.isSVGTag, n.transformTemplate, n.style);
	}
	renderInstance(e, t, n, r) {
		ed(e, t, n, r);
	}
	mount(e) {
		this.isSVGTag = $u(e.tagName), super.mount(e);
	}
};
// node_modules/motion-dom/dist/es/render/utils/shallow-compare.mjs
function rd(e, t) {
	if (!Array.isArray(t)) return !1;
	let n = t.length;
	if (n !== e.length) return !1;
	for (let r = 0; r < n; r++) if (t[r] !== e[r]) return !1;
	return !0;
}
// node_modules/motion-dom/dist/es/render/utils/animation-state.mjs
var id = [...xl].reverse(), ad = (e) => e?.out === !0 ? e : e?.out;
function od(e) {
	let t = (t) => Promise.all(t.map(({ animation: t, options: n }) => Mo(e, t, n))), n = cd(), r = !0, i = !1;
	function a(a) {
		let { props: o, parent: s, manuallyAnimateOnMount: c } = e, { initial: l } = o, u = r || i, d = [], f = (t = l) => typeof t != "boolean" && R(e, Array.isArray(t) ? t[0] : t, e.presenceContext?.custom) || void 0, p = /* @__PURE__ */ new Map(), m = {}, h = Infinity, g = e;
		do
			g = g.props.inherit !== !1 && g.parent;
		while (g && !g.isControllingVariants);
		let _ = u && ad(f(l ?? (g && g.props.initial))?.transition);
		if (id.forEach((t, r) => {
			let i = n[t], l = o[t], f = g && g.props[t], v = l === void 0 ? bl(f) || f === !1 ? f : void 0 : l, y = bl(v), b = t === a ? i.isActive : null, x = y && l === void 0 && !(u && c);
			if (i.protectedKeys = { ...m }, !i.isActive && b === null || !v && !i.prevProp || yl(v) || typeof v == "boolean") return;
			if (b === !1 && (h = r), t === "exit" && i.isActive && b !== !0) {
				m = {
					...m,
					...i.prevResolvedValues
				};
				return;
			}
			let S = sd(i.prevProp, v), C = S || y && (b && !x || r > h), w = !1, ee = Array.isArray(v) ? v : [v], T = {}, te;
			if (b !== !1) for (let n of ee) {
				let { transition: r, transitionEnd: i, ...a } = R(e, n, _o(e, t)) || {};
				T = {
					...T,
					...a,
					...i
				}, te = ad(r) || te;
			}
			let { prevResolvedValues: ne } = i;
			for (let t in {
				...ne,
				...T
			}) {
				if (t in m) continue;
				let n = T[t], r = ne[t], a = Array.isArray(n) && Array.isArray(r) ? !rd(n, r) || S : n !== r, o;
				if (a && n == null) p.has(t) || p.set(t, i.prevOut);
				else if (a || n !== void 0 && p.has(t)) {
					C = !0, o = p.get(t) || _, p.delete(t) && (w = !0), i.needsAnimating[t] = !0;
					let n = e.getValue(t);
					n && (n.liveStyle = !1);
				} else i.protectedKeys[t] = !0;
				i.out[t] = o;
			}
			if (i.prevProp = v, i.prevResolvedValues = T, i.prevOut = te, i.isActive && (m = {
				...m,
				...T
			}), C && (!(x && S) || w)) for (let n of ee) {
				let r = { type: t };
				if (typeof n == "string" && u && c && s?.enteringChildren) {
					let t = R(s, n)?.transition?.delayChildren;
					r.delay = Xa(s.enteringChildren, e, t);
				}
				d.push({
					animation: n,
					options: r
				});
			}
		}), p.size) {
			let t = {}, n = f(), r = n?.transition;
			p.forEach((i, a) => {
				i && (r = {
					...r || e.getDefaultTransition(),
					[a]: i
				});
				let s = e.getValue(a);
				s && (s.liveStyle = !0);
				let c = n && !Array.isArray(l) ? n[a] : void 0, u = e.getBaseTargetFromProps(o, a);
				t[a] = (c === void 0 ? u !== void 0 && !Co(u) ? u : e.initialValues[a] === void 0 ? e.baseTarget[a] : void 0 : c) ?? null;
			}), r && (t.transition = r), d.push({ animation: t });
		}
		let v = u && e.blockInitialAnimation || r && !c && (o.initial === !1 || o.initial === o.animate);
		return r = i = !1, !v && d.length ? t(d) : Promise.resolve();
	}
	function o(t, r) {
		if (n[t].isActive === r) return Promise.resolve();
		e.variantChildren?.forEach((e) => e.animationState?.setActive(t, r)), n[t].isActive = r;
		let i = a(t);
		for (let e in n) n[e].protectedKeys = {};
		return i;
	}
	return {
		animateChanges: a,
		setActive: o,
		setAnimateFunction: (n) => {
			t = n(e);
		},
		getState: () => n,
		reset: () => {
			n = cd(), i = !0;
		}
	};
}
function sd(e, t) {
	return typeof t == "string" ? t !== e : Array.isArray(t) ? !rd(t, e) : !1;
}
function cd() {
	let e = {};
	for (let t of xl) e[t] = {
		isActive: t === "animate",
		protectedKeys: {},
		needsAnimating: {},
		prevResolvedValues: {},
		out: {}
	};
	return e;
}
// node_modules/motion-dom/dist/es/projection/node/group.mjs
var ld = (e) => !e.isLayoutDirty && e.willUpdate(!1);
function ud() {
	let e = /* @__PURE__ */ new Set(), t = /* @__PURE__ */ new WeakMap(), n = () => e.forEach(ld);
	return {
		add: (r) => {
			e.add(r), t.set(r, r.addEventListener("willUpdate", n));
		},
		remove: (r) => {
			e.delete(r);
			let i = t.get(r);
			i && (i(), t.delete(r)), n();
		},
		dirty: n
	};
}
// node_modules/framer-motion/dist/es/context/MotionConfigContext.mjs
var dd = /* @__PURE__ */ (0, b.createContext)({
	transformPagePoint: (e) => e,
	isStatic: !1,
	reducedMotion: "never"
});
// node_modules/framer-motion/dist/es/utils/use-composed-ref.mjs
function fd(e, t) {
	if (typeof e == "function") return e(t);
	e != null && (e.current = t);
}
function pd(...e) {
	return (t) => {
		let n = !1, r = e.map((e) => {
			let r = fd(e, t);
			return !n && typeof r == "function" && (n = !0), r;
		});
		if (n) return () => {
			for (let t = 0; t < r.length; t++) {
				let n = r[t];
				typeof n == "function" ? n() : fd(e[t], null);
			}
		};
	};
}
function md(...e) {
	return b.useCallback(pd(...e), e);
}
// node_modules/framer-motion/dist/es/components/AnimatePresence/PopChild.mjs
var q = We(), hd = (e) => {
	let { width: t, height: n } = e?.getBoundingClientRect() || {};
	return [t / e?.offsetWidth || 1, n / e?.offsetHeight || 1];
}, gd = (e) => {
	let { left: t, top: n } = e.getBoundingClientRect(), r = e;
	for (; r = r.parentElement || r.parentNode?.host;) {
		let { scrollLeft: e, scrollTop: i } = r;
		if (e || i) {
			let [a, o] = hd(r);
			t += e * a, n += i * o;
		}
		if (getComputedStyle(r).position === "fixed") break;
	}
	let [i, a] = hd(e.offsetParent);
	return [t / i, n / a];
}, _d = class extends b.Component {
	getSnapshotBeforeUpdate(e) {
		let t = this.props.getElement();
		if (Ho(t) && e.isPresent && !this.props.isPresent && this.props.pop !== !1) {
			let e = t.offsetParent, n = Ho(e) && e.offsetWidth || 0, r = Ho(e) && e.offsetHeight || 0, i = getComputedStyle(t), a = this.props.sizeRef.current;
			a.height = parseFloat(i.height), a.width = parseFloat(i.width), a.top = t.offsetTop, a.left = t.offsetLeft, a.right = n - a.width - a.left, a.bottom = r - a.height - a.top, a.direction = i.direction, a.point = gd(t);
		}
		return null;
	}
	componentDidUpdate() {}
	render() {
		return this.props.children;
	}
};
function vd({ children: e, isPresent: t, anchorX: n, anchorY: r, root: i, pop: a, popNode: o }) {
	let s = (0, b.useId)(), c = (0, b.useRef)(null), l = (0, b.useRef)({
		width: 0,
		height: 0,
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		direction: "ltr"
	}), { nonce: u } = (0, b.useContext)(dd), d = md(c, a === !1 ? void 0 : e.props?.ref ?? e?.ref), f = () => c.current || o?.current?.current, p = (e) => {
		let { width: t, height: i, top: a, left: o, right: c, bottom: u, direction: d } = l.current, f = d === "rtl", p = n === "left" ? f ? `right:${c}` : `left:${o}` : f ? `left:${o}` : `right:${c}`, m = r === "bottom" ? `bottom:${u}` : `top:${a}`;
		e?.insertRule(`[data-motion-pop-id="${s}"]{position:absolute!important;width:${t}px!important;height:${i}px!important;${p}px!important;${m}px!important}`);
	};
	return (0, b.useInsertionEffect)(() => {
		let { width: e, height: n } = l.current, r = f();
		if (t || a === !1 || !r || !e || !n) return;
		r.dataset.motionPopId = s;
		let o = r.ownerDocument, c = o.createElement("style");
		u && (c.nonce = u);
		let d = i ?? o.head;
		d.appendChild(c), p(c.sheet);
		let m = 0, h = 0;
		return Ts.setup(() => {
			let [e, t] = gd(r);
			m = l.current.point[0] - e, h = l.current.point[1] - t;
		}), Ts.read(() => {
			let { sheet: e } = c;
			if (!e || !m && !h) return;
			let t = l.current;
			t.left += m, t.right -= m, t.top += h, t.bottom -= h, e.deleteRule(0), p(e);
		}), () => {
			r.removeAttribute("data-motion-pop-id"), d.contains(c) && d.removeChild(c);
		};
	}, [t]), (0, q.jsx)(_d, {
		isPresent: t,
		getElement: f,
		sizeRef: l,
		pop: a,
		children: a === !1 ? e : b.cloneElement(e, { ref: d })
	});
}
// node_modules/framer-motion/dist/es/components/AnimatePresence/PresenceChild.mjs
var yd = ({ children: e, initial: t, isPresent: n, onExitComplete: r, custom: i, presenceAffectsLayout: a, mode: o, anchorX: s, anchorY: c, root: l }) => {
	let u = Ke(bd), d = (0, b.useId)(), f = (0, b.useRef)(), p = (0, b.useRef)(n), m = (0, b.useRef)(r);
	qe(() => {
		p.current = n, m.current = r;
	});
	let h = !0, g = (0, b.useMemo)(() => (h = !1, {
		id: d,
		initial: t,
		isPresent: n,
		custom: i,
		onExitComplete: (e) => {
			u.set(e, !0);
			for (let e of u.values()) if (!e) return;
			r && r();
		},
		register: (e, t) => (u.set(e, !1), t && t.parent?.presenceContext?.id !== d && (f.current = t), () => {
			u.delete(e), !p.current && !u.size && m.current?.();
		})
	}), [
		n,
		u,
		r
	]);
	return a && h && (g = { ...g }), (0, b.useMemo)(() => {
		u.forEach((e, t) => u.set(t, !1));
	}, [n]), b.useEffect(() => {
		!n && !u.size && r && r();
	}, [n]), e = (0, q.jsx)(vd, {
		pop: o === "popLayout",
		isPresent: n,
		anchorX: s,
		anchorY: c,
		root: l,
		popNode: f,
		children: e
	}), (0, q.jsx)(Je.Provider, {
		value: g,
		children: e
	});
};
function bd() {
	return /* @__PURE__ */ new Map();
}
// node_modules/framer-motion/dist/es/components/AnimatePresence/use-presence.mjs
function xd(e = !0) {
	let t = (0, b.useContext)(Je);
	if (t === null) return [!0, null];
	let { isPresent: n, onExitComplete: r, register: i } = t, a = (0, b.useId)();
	(0, b.useEffect)(() => {
		if (e) return i(a);
	}, [e]);
	let o = (0, b.useCallback)(() => e && r && r(a), [
		a,
		r,
		e
	]);
	return !n && r ? [!1, o] : [!0];
}
// node_modules/framer-motion/dist/es/components/AnimatePresence/utils.mjs
var Sd = (e) => e.key || "";
function Cd(e) {
	let t = [];
	return b.Children.forEach(e, (e) => {
		(0, b.isValidElement)(e) && t.push(e);
	}), t;
}
// node_modules/framer-motion/dist/es/components/AnimatePresence/index.mjs
var J = ({ children: e, custom: t, initial: n = !0, onExitComplete: r, presenceAffectsLayout: i = !0, mode: a = "sync", propagate: o = !1, anchorX: s = "left", anchorY: c = "top", root: l }) => {
	let [u, d] = xd(o), f = (0, b.useMemo)(() => Cd(e), [e]), p = o && !u ? [] : f.map(Sd), m = (0, b.useRef)(!0), h = Ke(() => /* @__PURE__ */ new Map()), g = (0, b.useRef)(/* @__PURE__ */ new Set()), [_, v] = (0, b.useState)(f), [y, x] = (0, b.useState)(f);
	qe(() => {
		o && !u && !y.length && d?.();
	}, [
		u,
		o,
		y.length,
		d
	]);
	let S = (0, b.useRef)();
	(0, b.useEffect)(() => () => {
		let e = S.current;
		S.current = void 0, e?.();
	}, [y]), qe(() => {
		m.current = !1;
		for (let e = 0; e < y.length; e++) {
			let t = Sd(y[e]);
			p.includes(t) ? (h.delete(t), g.current.delete(t)) : h.get(t) !== !0 && h.set(t, !1);
		}
	}, [
		y,
		p.length,
		p.join("-")
	]);
	let C = [];
	if (f !== _) {
		let e = [...f], t = 0;
		for (let n of y) {
			let r = p.indexOf(Sd(n));
			r === -1 ? (e.splice(t++, 0, n), C.push(n)) : t = r + C.length + 1;
		}
		return C.every((e) => h.get(Sd(e))) ? e = f : a === "wait" && (e = C), x(Cd(e)), v(f), null;
	}
	let { forceRender: w } = (0, b.useContext)(Ge);
	return (0, q.jsx)(q.Fragment, { children: y.map((e) => {
		let _ = Sd(e), b = o && !u ? !1 : f === y || p.includes(_);
		return (0, q.jsx)(yd, {
			isPresent: b,
			initial: !m.current || n ? void 0 : !1,
			custom: t,
			presenceAffectsLayout: i,
			mode: a,
			root: l,
			onExitComplete: b ? void 0 : () => {
				if (g.current.has(_)) return;
				if (h.has(_)) g.current.add(_), h.set(_, !0);
				else return;
				let e = !0;
				h.forEach((t) => {
					t || (e = !1);
				}), e && (w?.(), v([]), o && d?.(), S.current = r);
			},
			anchorX: s,
			anchorY: c,
			children: e
		}, _);
	}) });
}, wd = /* @__PURE__ */ (0, b.createContext)(null);
// node_modules/framer-motion/dist/es/utils/use-is-mounted.mjs
function Td() {
	let e = (0, b.useRef)(!1);
	return qe(() => (e.current = !0, () => {
		e.current = !1;
	}), []), e;
}
// node_modules/framer-motion/dist/es/utils/use-force-update.mjs
function Ed() {
	let e = Td(), [t, n] = (0, b.useState)(0), r = (0, b.useCallback)(() => {
		e.current && n(t + 1);
	}, [t]);
	return [(0, b.useCallback)(() => P.postRender(r), [r]), t];
}
// node_modules/framer-motion/dist/es/components/LayoutGroup/index.mjs
var Dd = (e) => e === !0, Od = (e) => Dd(e === !0) || e === "id", kd = ({ children: e, id: t, inherit: n = !0 }) => {
	let r = (0, b.useContext)(Ge), i = (0, b.useContext)(wd), [a, o] = Ed(), s = (0, b.useRef)(null), c = r.id || i;
	s.current === null && (Od(n) && c && (t = t ? c + "-" + t : c), s.current = {
		id: t,
		group: Dd(n) && r.group || ud()
	});
	let l = (0, b.useMemo)(() => ({
		...s.current,
		forceRender: a
	}), [o]);
	return (0, q.jsx)(Ge.Provider, {
		value: l,
		children: e
	});
}, Ad = /* @__PURE__ */ (0, b.createContext)({ strict: !1 }), jd = {
	animation: ["variants", ...xl],
	exit: ["exit"],
	drag: ["drag", "dragControls"],
	focus: ["whileFocus"],
	hover: [
		"whileHover",
		"onHoverStart",
		"onHoverEnd"
	],
	tap: [
		"whileTap",
		"onTap",
		"onTapStart",
		"onTapCancel"
	],
	pan: [
		"onPan",
		"onPanStart",
		"onPanSessionStart",
		"onPanEnd"
	],
	inView: [
		"whileInView",
		"onViewportEnter",
		"onViewportLeave"
	],
	layout: ["layout", "layoutId"]
}, Md = !1;
function Nd() {
	if (Md) return;
	let e = {};
	for (let t in jd) e[t] = { isEnabled: (e) => jd[t].some((t) => !!e[t]) };
	Ml(e), Md = !0;
}
function Pd() {
	return Nd(), Nl();
}
// node_modules/framer-motion/dist/es/motion/features/load-features.mjs
function Fd(e) {
	let t = Pd();
	for (let n in e) t[n] = {
		...t[n],
		...e[n]
	};
	Ml(t);
}
// node_modules/framer-motion/dist/es/context/MotionContext/index.mjs
var Id = /* @__PURE__ */ (0, b.createContext)({});
// node_modules/framer-motion/dist/es/context/MotionContext/utils.mjs
function Y(e, t) {
	if (Cl(e)) {
		let { initial: t, animate: n } = e;
		return {
			initial: t === !1 || bl(t) ? t : void 0,
			animate: bl(n) ? n : void 0
		};
	}
	return e.inherit === !1 ? {} : t;
}
// node_modules/framer-motion/dist/es/context/MotionContext/create.mjs
function Ld(e) {
	let { initial: t, animate: n } = Y(e, (0, b.useContext)(Id));
	return (0, b.useMemo)(() => ({
		initial: t,
		animate: n
	}), [Rd(t), Rd(n)]);
}
function Rd(e) {
	return Array.isArray(e) ? e.join(" ") : e;
}
// node_modules/framer-motion/dist/es/render/html/utils/create-render-state.mjs
var zd = () => ({
	style: {},
	transform: {},
	transformOrigin: {},
	vars: {}
});
// node_modules/framer-motion/dist/es/render/html/use-props.mjs
function Bd(e, t, n) {
	for (let r in t) !Co(t[r]) && !Ll(r, n) && (e[r] = t[r]);
}
function Vd({ transformTemplate: e }, t) {
	return (0, b.useMemo)(() => {
		let n = zd();
		return Yo(n, t, e), Object.assign({}, n.vars, n.style);
	}, [t]);
}
function Hd(e, t) {
	let n = e.style || {}, r = {};
	return Bd(r, n, e), Object.assign(r, Vd(e, t)), r;
}
function Ud(e, t) {
	let n = {}, r = Hd(e, t);
	return e.drag && e.dragListener !== !1 && (n.draggable = !1, r.userSelect = r.WebkitUserSelect = r.WebkitTouchCallout = "none", r.touchAction = e.drag === !0 ? "none" : `pan-${e.drag === "x" ? "y" : "x"}`), e.tabIndex === void 0 && (e.onTap || e.onTapStart || e.whileTap) && (n.tabIndex = 0), n.style = r, n;
}
// node_modules/framer-motion/dist/es/render/svg/utils/create-render-state.mjs
var Wd = () => ({
	...zd(),
	attrs: {}
});
// node_modules/framer-motion/dist/es/render/svg/use-props.mjs
function Gd(e, t, n, r) {
	let i = (0, b.useMemo)(() => {
		let n = Wd();
		return es(n, t, $u(r), e.transformTemplate, e.style), {
			...n.attrs,
			style: { ...n.style }
		};
	}, [t]);
	if (e.style) {
		let t = {};
		return Bd(t, e.style, e), {
			...i,
			style: {
				...t,
				...i.style
			}
		};
	}
	return i;
}
// node_modules/framer-motion/dist/es/motion/utils/valid-prop.mjs
var Kd = /* @__PURE__ */ new Set(/* @__PURE__ */ "animate.exit.variants.initial.style.values.transition.transformTemplate.custom.inherit.onBeforeLayoutMeasure.onAnimationStart.onAnimationComplete.onUpdate.onDragStart.onDrag.onDragEnd.onMeasureDragConstraints.onDirectionLock.onDragTransitionEnd._dragX._dragY.onHoverStart.onHoverEnd.onViewportEnter.onViewportLeave.globalTapTarget.tap.propagate.ignoreStrict.viewport.pinch".split("."));
function qd(e) {
	return e.startsWith("while") || e.startsWith("drag") && e !== "draggable" || e.startsWith("layout") || e.startsWith("onTap") || e.startsWith("onPan") || e.startsWith("onLayout") || Kd.has(e);
}
// node_modules/framer-motion/dist/es/render/dom/utils/filter-props.mjs
function Jd(e, t) {
	return e.startsWith("on") ? !qd(e) : t?.(e) ?? !qd(e);
}
function Yd(e, t, n, r) {
	let i = {};
	for (let a in e) a === "values" && typeof e.values == "object" || Co(e[a]) || (a === "fx" ? e.fx && (i.fx = "") : (Jd(a, r) || n === !0 && qd(a) || !t && !qd(a) || e.draggable && a.startsWith("onDrag")) && (i[a] = e[a]));
	return i;
}
// node_modules/framer-motion/dist/es/render/svg/lowercase-elements.mjs
var Xd = [
	"animate",
	"circle",
	"defs",
	"desc",
	"ellipse",
	"g",
	"image",
	"line",
	"filter",
	"marker",
	"mask",
	"metadata",
	"path",
	"pattern",
	"polygon",
	"polyline",
	"rect",
	"stop",
	"switch",
	"symbol",
	"svg",
	"text",
	"tspan",
	"use",
	"view"
];
// node_modules/framer-motion/dist/es/render/dom/utils/is-svg-component.mjs
function Zd(e) {
	return typeof e != "string" || e.includes("-") ? !1 : !!(Xd.indexOf(e) > -1 || /[A-Z]/u.test(e));
}
// node_modules/framer-motion/dist/es/render/dom/use-render.mjs
function Qd(e, t, n, { latestValues: r }, i, a = !1, o, s) {
	let c = (o ?? Zd(e) ? Gd : Ud)(t, r, i, e), l = Yd(t, typeof e == "string", a, s), u = e === b.Fragment ? {} : {
		...l,
		...c,
		ref: n
	}, { children: d } = t, f = (0, b.useMemo)(() => Co(d) ? d.get() : d, [d]);
	return (0, b.createElement)(e, {
		...u,
		children: f
	});
}
// node_modules/framer-motion/dist/es/motion/utils/use-visual-state.mjs
function $d({ scrapeMotionValuesFromProps: e, createRenderState: t }, n, r, i) {
	return {
		latestValues: ef(n, r, i, e),
		renderState: t()
	};
}
function ef(e, t, n, r) {
	let i = {}, a = r(e, {});
	for (let e in a) i[e] = Ns(a[e]);
	let { initial: o, animate: s } = e, c = Cl(e), l = wl(e);
	t && l && !c && e.inherit !== !1 && (o === void 0 && (o = t.initial), s === void 0 && (s = t.animate));
	let u = n ? n.initial === !1 : !1;
	u ||= o === !1;
	let d = u ? s : o;
	if (d && typeof d != "boolean" && !yl(d)) {
		let t = Array.isArray(d) ? d : [d];
		for (let n = 0; n < t.length; n++) {
			let r = L(e, t[n]);
			if (r) {
				let { transitionEnd: e, transition: t, ...n } = r;
				for (let e in n) {
					let t = n[e];
					if (Array.isArray(t)) {
						let e = u ? t.length - 1 : 0;
						t = t[e];
					}
					t !== null && (i[e] = t);
				}
				for (let t in e) i[t] = e[t];
			}
		}
	}
	return i;
}
var tf = (e) => (t, n) => {
	let r = (0, b.useContext)(Id), i = (0, b.useContext)(Je), a = () => $d(e, t, r, i);
	return n ? a() : Ke(a);
}, nf = /*@__PURE__*/ tf({
	scrapeMotionValuesFromProps: Rl,
	createRenderState: zd
}), rf = /*@__PURE__*/ tf({
	scrapeMotionValuesFromProps: td,
	createRenderState: Wd
}), af = /* @__PURE__ */ Symbol.for("motionComponentSymbol");
// node_modules/framer-motion/dist/es/motion/utils/use-motion-ref.mjs
function of(e, t, n) {
	let r = (0, b.useRef)(n);
	(0, b.useInsertionEffect)(() => {
		r.current = n;
	});
	let i = (0, b.useRef)(null);
	return (0, b.useCallback)((n) => {
		n && e.onMount?.(n), t && (n ? t.mount(n) : t.unmount());
		let a = r.current;
		if (typeof a == "function") {
			if (n) {
				let e = a(n);
				typeof e == "function" && (i.current = e);
			} else i.current ? (i.current(), i.current = null) : a(n);
		} else a && (a.current = n);
	}, [t]);
}
// node_modules/framer-motion/dist/es/context/SwitchLayoutGroupContext.mjs
var sf = /* @__PURE__ */ (0, b.createContext)({});
// node_modules/framer-motion/dist/es/motion/utils/use-visual-element.mjs
function cf(e, t, n, r, i, a) {
	let { visualElement: o } = (0, b.useContext)(Id), s = (0, b.useContext)(Ad), c = (0, b.useContext)(Je), l = (0, b.useContext)(dd), u = l.reducedMotion, d = l.skipAnimations, f = (0, b.useRef)(null), p = (0, b.useRef)(!1);
	r ||= s.renderer, !f.current && r && (f.current = r(e, {
		visualState: t,
		parent: o,
		props: n,
		presenceContext: c,
		blockInitialAnimation: c ? c.initial === !1 : !1,
		reducedMotionConfig: u,
		skipAnimations: d,
		isSVG: a
	}), p.current && f.current && (f.current.manuallyAnimateOnMount = !0));
	let m = f.current, h = (0, b.useContext)(sf);
	m && !m.projection && i && (m.type === "html" || m.type === "svg") && i.create(m, n, h), (0, b.useInsertionEffect)(() => {
		m && m.props !== n && m.update(n, c);
	});
	let g = n[Eo], _ = (0, b.useRef)(!!g && typeof window < "u" && !window.MotionHandoffIsComplete?.(g) && window.MotionHasOptimisedAnimation?.(g));
	return qe(() => {
		p.current && m && (m.animationState?.animateChanges(), m.enteringChildren = void 0);
	}, []), qe(() => {
		p.current = !0, m && (window.MotionIsMounted = !0, m.updateFeatures(), m.scheduleRenderMicrotask(), _.current && m.animationState && m.animationState.animateChanges());
	}), (0, b.useEffect)(() => {
		m && (!_.current && m.animationState && m.animationState.animateChanges(), _.current &&= (queueMicrotask(() => {
			window.MotionHandoffMarkAsComplete?.(g);
		}), !1), m.enteringChildren = void 0);
	}), m;
}
// node_modules/framer-motion/dist/es/motion/index.mjs
function lf(e, { forwardMotionProps: t = !1, type: n } = {}, r, i) {
	r && Fd(r);
	let a = n ? n === "svg" : Zd(e), o = a ? rf : nf;
	function s(n, s) {
		let c, l = uf(n);
		Ke(() => !!gl.current?.sharedNodes.get(l)?.lead && n.initial) && (n = {
			...n,
			initial: !1
		});
		let u = {
			...(0, b.useContext)(dd),
			...n,
			layoutId: l
		}, { isStatic: d, isValidProp: f } = u, p = Ld(n), m = o(n, d);
		if (!d && typeof window < "u") {
			df(u, r);
			let t = ff(u);
			p.visualElement = cf(e, m, u, i, t.ProjectionNode, a), (t.isEnabled || p.visualElement?.projection?.options.layoutId) && (c = t.MeasureLayout);
		}
		return (0, q.jsxs)(Id.Provider, {
			value: p,
			children: [c && p.visualElement ? (0, q.jsx)(c, {
				visualElement: p.visualElement,
				...u
			}) : null, Qd(e, n, of(m, p.visualElement, s), m, d, t, a, f)]
		});
	}
	s.displayName = `motion.${typeof e == "string" ? e : `create(${e.displayName ?? e.name ?? ""})`}`;
	let c = (0, b.forwardRef)(s);
	return c[af] = e, c;
}
function uf({ layoutId: e }) {
	let t = (0, b.useContext)(Ge).id;
	return t && e !== void 0 ? t + "-" + e : e;
}
function df(e, t) {
	(0, b.useContext)(Ad).strict;
}
function ff(e) {
	let { drag: t, layout: n } = Pd();
	if (!t && !n) return {};
	let r = {
		...t,
		...n
	};
	return {
		MeasureLayout: r.MeasureLayout,
		isEnabled: t?.isEnabled(e) || n?.isEnabled(e),
		ProjectionNode: r.ProjectionNode
	};
}
// node_modules/framer-motion/dist/es/render/components/create-proxy.mjs
function pf(e, t) {
	if (typeof Proxy > "u") return lf;
	let n = /* @__PURE__ */ new Map(), r = (n, r) => lf(n, r, e, t);
	return new Proxy((e, t) => r(e, t), { get: (i, a) => a === "create" ? r : (n.has(a) || n.set(a, lf(a, void 0, e, t)), n.get(a)) });
}
// node_modules/framer-motion/dist/es/render/dom/create-visual-element.mjs
var mf = (e, t) => t.isSVG ?? Zd(e) ? new nd(t) : new Bl(t, { allowProjection: e !== b.Fragment }), hf = class extends Zu {
	constructor(e) {
		super(e), e.animationState ||= od(e);
	}
	updateAnimationControlsSubscription() {
		let { animate: e } = this.node.getProps();
		yl(e) && (this.unmountControls = e.subscribe(this.node));
	}
	mount() {
		this.updateAnimationControlsSubscription();
	}
	update() {
		this.node.getProps().animate !== this.node.prevProps?.animate && this.updateAnimationControlsSubscription();
	}
	unmount() {
		this.node.animationState.reset(), this.unmountControls?.();
	}
}, gf = 0, _f = {
	animation: { Feature: hf },
	exit: { Feature: class extends Zu {
		constructor() {
			super(...arguments), this.id = gf++;
		}
		update() {
			let { presenceContext: e, animationState: t } = this.node;
			if (!e || !t) return;
			let { isPresent: n, onExitComplete: r } = e;
			if (n === !this.exit) return;
			if (n) {
				if (this.exit === !0) {
					let { initial: e } = this.node.getProps();
					if (e && !Array.isArray(e)) {
						let { transition: t, transitionEnd: n, ...r } = R(this.node, e) || {};
						for (let e in r) this.node.getValue(e)?.jump(r[e]);
					}
					this.node.blockInitialAnimation = !1, t.reset(), t.animateChanges();
				} else t.setActive("exit", !1);
				this.exit = void 0;
				return;
			}
			let i = this.exit = t.setActive("exit", !0);
			r && i.then(() => {
				this.exit === i && (this.exit = !0, r(this.id));
			});
		}
		mount() {
			let { register: e } = this.node.presenceContext || {};
			e && (this.unmount = e(this.id, this.node)), this.update();
		}
		unmount() {}
	} }
}, vf = class extends Zu {
	constructor(e) {
		super(e), this.removeGroupControls = rt, this.removeListeners = rt, this.controls = new Au(e);
	}
	mount() {
		let { dragControls: e } = this.node.getProps();
		e && (this.removeGroupControls = e.subscribe(this.controls)), this.removeListeners = this.controls.addListeners() || rt;
	}
	update() {
		let { dragControls: e, drag: t } = this.node.getProps(), { dragControls: n, drag: r } = this.node.prevProps || {};
		e !== n && (this.removeGroupControls(), e && (this.removeGroupControls = e.subscribe(this.controls))), r && !t && this.controls.stop(void 0, void 0, r);
	}
	unmount() {
		this.removeGroupControls(), this.removeListeners(), this.controls.isDragging || this.controls.endPanSession();
	}
}, yf = (e) => (t, n) => {
	e && P.update(() => e(t, n), !1, !0);
}, bf = class extends Zu {
	constructor() {
		super(...arguments), this.removePointerDownListener = rt;
	}
	onPointerDown(e) {
		this.session = new nu(e, this.createPanHandlers(), {
			transformPagePoint: this.node.getTransformPagePoint(),
			contextWindow: this.node.current?.ownerDocument.defaultView
		});
	}
	createPanHandlers() {
		let { onPanSessionStart: e, onPanStart: t, onPan: n, onPanEnd: r } = this.node.getProps();
		return {
			onSessionStart: yf(e),
			onStart: yf(t),
			onMove: yf(n),
			onEnd: (e, t) => {
				delete this.session, r && P.postRender(() => r(e, t));
			}
		};
	}
	mount() {
		this.removePointerDownListener = Wl(this.node.current, "pointerdown", (e) => this.onPointerDown(e));
	}
	update() {
		this.session?.updateHandlers(this.createPanHandlers());
	}
	unmount() {
		this.removePointerDownListener(), this.session?.end();
	}
}, xf = !1, Sf = ({ layout: e, layoutDependency: t, layoutAnchor: n }) => ({
	layout: e,
	layoutDependency: t,
	layoutAnchor: n,
	animationType: typeof e == "string" ? e : "both"
}), Cf = (e, t) => {
	let { snapshot: n } = e, r = e.getStack();
	r?.remove(e);
	let i = r?.lead;
	if (r?.prevLead === e && i.resumeFrom === e && (i.resumeFrom = i.currentAnimation = e.resumingFrom = void 0), e.options.layoutId = t, !t) e.needsShow = !0;
	else return e.root.registerSharedNode(t, e), () => {
		let { resumeFrom: t } = e;
		t?.isPresent !== !1 && e.getStack().members.includes(t) && (t.hide(), e.resumeFrom = void 0, e.snapshot = n);
	};
}, wf = class extends b.Component {
	componentDidMount() {
		let { visualElement: e, layoutGroup: t, switchLayoutGroup: n, layoutId: r } = this.props, { projection: i } = e;
		i && (t.group?.add(i), r && n?.register?.(i), xf && i.root.didUpdate(), i.options.layoutId !== r && Cf(i, r)?.(), i.addEventListener("animationComplete", () => this.safeToRemove()), i.setOptions({
			...i.options,
			...Sf(this.props),
			onExitComplete: () => this.safeToRemove()
		})), Fc.hasEverUpdated = !0;
	}
	getSnapshotBeforeUpdate(e) {
		let { layoutDependency: t, layoutId: n, visualElement: r, drag: i, isPresent: a } = this.props, { projection: o } = r;
		return o && (o.isPresent = a, this.takeOver = e.layoutId === n ? void 0 : (o.willUpdate(), Cf(o, n)), o.setOptions({
			...o.options,
			...Sf(this.props)
		}), xf = !0, i || e.layoutDependency !== t || t === void 0 || e.isPresent !== a ? o.willUpdate() : this.safeToRemove(), e.isPresent !== a && (a ? o.promote() : o.relegate() || P.postRender(() => {
			o.getStack()?.members.length || this.safeToRemove();
		}))), null;
	}
	componentDidUpdate() {
		let { projection: e } = this.props.visualElement;
		e && (this.takeOver?.(), e.root.didUpdate(), Ts.postRender(() => {
			!e.currentAnimation && e.isLead() && this.safeToRemove();
		}));
	}
	componentWillUnmount() {
		let { visualElement: e, layoutGroup: t, switchLayoutGroup: n } = this.props, { projection: r } = e;
		xf = !0, r && (r.scheduleCheckAfterUnmount(), t.group?.remove(r), n?.deregister?.(r));
	}
	safeToRemove() {
		this.props.safeToRemove?.();
	}
	render() {
		return null;
	}
};
function Tf(e) {
	let [t, n] = xd(), r = (0, b.useContext)(Ge);
	return (0, q.jsx)(wf, {
		...e,
		layoutGroup: r,
		switchLayoutGroup: (0, b.useContext)(sf),
		isPresent: t,
		safeToRemove: n
	});
}
// node_modules/framer-motion/dist/es/motion/features/drag.mjs
var Ef = {
	pan: { Feature: bf },
	drag: {
		Feature: vf,
		ProjectionNode: _l,
		MeasureLayout: Tf
	}
};
// node_modules/framer-motion/dist/es/gestures/hover.mjs
function Df(e, t, n, r, i) {
	let { props: a } = e, o = "while" + n;
	!i && e.animationState && a[o] && e.animationState.setActive(o, r === "Start");
	let s = a["on" + n + r];
	s && P.postRender(() => s(t, Hl(t)));
}
var Of = class extends Zu {
	mount() {
		let { current: e } = this.node;
		e && (this.unmount = zu(e, (e, t) => (Df(this.node, t, "Hover", "Start"), (e) => Df(this.node, e, "Hover", "End"))));
	}
	unmount() {}
}, kf = class extends Zu {
	constructor() {
		super(...arguments), this.isActive = !1;
	}
	onFocus() {
		let e = !1;
		try {
			e = this.node.current.matches(":focus-visible");
		} catch {
			e = !0;
		}
		e && this.node.animationState && (this.node.animationState.setActive("whileFocus", !0), this.isActive = !0);
	}
	onBlur() {
		this.isActive && this.node.animationState && (this.node.animationState.setActive("whileFocus", !1), this.isActive = !1);
	}
	mount() {
		this.unmount = it(ml(this.node.current, "focus", () => this.onFocus()), ml(this.node.current, "blur", () => this.onBlur()));
	}
	unmount() {}
};
// node_modules/framer-motion/dist/es/gestures/press.mjs
function Af(e, t, n, r) {
	e.current instanceof HTMLButtonElement && e.current.disabled || Df(e, t, "Tap", n, r);
}
var jf = class extends Zu {
	constructor() {
		super(...arguments), this.options = {};
	}
	mount() {
		let { current: e } = this.node;
		e && (this.update(), this.unmount = Xu(e, (e, t) => (Af(this.node, t, "Start"), {
			onComplete: (e, { success: t }) => Af(this.node, e, t ? "" : "Cancel"),
			onRepeat: () => Af(this.node, t, "", !0)
		}), this.options));
	}
	update() {
		let { options: e, node: t } = this, { globalTapTarget: n, propagate: r, tap: i } = t.props;
		for (let t in e) delete e[t];
		Object.assign(e, i, {
			useGlobalTarget: n,
			stopPropagation: r?.tap === !1
		});
	}
	unmount() {}
}, Mf = /* @__PURE__ */ new WeakMap(), Nf = /* @__PURE__ */ new WeakMap(), Pf = (e) => {
	let t = Mf.get(e.target);
	t && t(e);
}, Ff = (e) => {
	e.forEach(Pf);
};
function If({ root: e, ...t }) {
	let n = e || document;
	Nf.has(n) || Nf.set(n, {});
	let r = Nf.get(n), i = JSON.stringify(t);
	return r[i] || (r[i] = new IntersectionObserver(Ff, {
		root: e,
		...t
	})), r[i];
}
function Lf(e, t, n) {
	let r = If(t);
	return Mf.set(e, n), r.observe(e), () => {
		Mf.delete(e), r.unobserve(e);
	};
}
// node_modules/framer-motion/dist/es/motion/features/viewport/index.mjs
var Rf = {
	some: 0,
	all: 1
}, zf = class extends Zu {
	constructor() {
		super(...arguments), this.hasEnteredView = !1, this.isInView = !1;
	}
	startObserver() {
		this.stopObserver?.();
		let { viewport: e = {} } = this.node.getProps(), { root: t, margin: n, amount: r = "some", once: i } = e, a = {
			root: t ? t.current : void 0,
			rootMargin: n,
			threshold: typeof r == "number" ? r : Rf[r]
		}, o = (e) => {
			let { isIntersecting: t } = e;
			if (this.isInView === t || (this.isInView = t, i && !t && this.hasEnteredView)) return;
			t && (this.hasEnteredView = !0), this.node.animationState && this.node.animationState.setActive("whileInView", t);
			let { onViewportEnter: n, onViewportLeave: r } = this.node.getProps(), a = t ? n : r;
			a && a(e);
		};
		this.stopObserver = Lf(this.node.current, a, o);
	}
	mount() {
		this.startObserver();
	}
	update() {
		if (typeof IntersectionObserver > "u") return;
		let { props: e, prevProps: t } = this.node;
		[
			"amount",
			"margin",
			"root"
		].some(Bf(e, t)) && this.startObserver();
	}
	unmount() {
		this.stopObserver?.(), this.hasEnteredView = !1, this.isInView = !1;
	}
};
function Bf({ viewport: e = {} }, { viewport: t = {} } = {}) {
	return (n) => e[n] !== t[n];
}
// node_modules/framer-motion/dist/es/render/components/motion/proxy.mjs
var Vf = /*@__PURE__*/ pf(/* @__PURE__ */ Object.assign({}, _f, {
	inView: { Feature: zf },
	tap: { Feature: jf },
	focus: { Feature: kf },
	hover: { Feature: Of }
}, Ef, { layout: {
	ProjectionNode: _l,
	MeasureLayout: Tf
} }), mf);
// node_modules/framer-motion/dist/es/utils/reduced-motion/use-reduced-motion.mjs
function Hf() {
	!Dl.current && kl();
	let [e] = (0, b.useState)(El.current);
	return e;
}
// node_modules/motion/dist/es/react.mjs
var Uf = g(), X = Vf, Wf = (0, b.createContext)(!1), Gf = () => (0, b.useContext)(Wf), Z = {
	press: {
		type: "spring",
		stiffness: 560,
		damping: 38
	},
	slider: {
		type: "spring",
		stiffness: 440,
		damping: 42
	},
	layout: {
		type: "spring",
		stiffness: 340,
		damping: 35
	}
}, Q = {
	instant: { duration: 0 },
	reveal: {
		duration: .18,
		ease: [
			.22,
			1,
			.36,
			1
		]
	},
	number: {
		duration: .24,
		ease: "easeOut"
	},
	feedback: {
		duration: .22,
		ease: "easeOut"
	}
};
// src/components/metrics.tsx
function Kf({ value: e, unit: t = "integer", locale: n = "en-US", currency: r = "USD" }) {
	let i = Gf(), a = {
		integer: { maximumFractionDigits: 0 },
		percent: {
			style: "percent",
			maximumFractionDigits: 2
		},
		currency: {
			style: "currency",
			currency: r
		},
		tokens: { maximumFractionDigits: 0 },
		duration: {
			style: "unit",
			unit: "millisecond",
			maximumFractionDigits: 2
		}
	}, o = Number.isFinite(e) ? new Intl.NumberFormat(n, a[t]).format(t === "percent" ? e / 100 : e) : "—", s = t === "tokens" && Number.isFinite(e) ? `${o} tokens` : o;
	return /* @__PURE__ */ (0, q.jsxs)("span", {
		className: "animated-number mono",
		children: [/* @__PURE__ */ (0, q.jsx)("span", {
			className: "sr-only",
			children: s
		}), /* @__PURE__ */ (0, q.jsx)(J, {
			initial: !1,
			children: /* @__PURE__ */ (0, q.jsx)(X.span, {
				"aria-hidden": "true",
				initial: {
					opacity: 0,
					y: i ? 0 : 6
				},
				animate: {
					opacity: 1,
					y: 0
				},
				exit: {
					opacity: 0,
					y: i ? 0 : -6
				},
				transition: i ? Q.instant : Q.number,
				children: s
			}, s)
		})]
	});
}
var qf = {
	idle: {
		label: "Idle",
		Icon: O
	},
	running: {
		label: "Running",
		Icon: ke
	},
	paused: {
		label: "Paused",
		Icon: Oe
	},
	completed: {
		label: "Completed",
		Icon: se
	},
	blocked: {
		label: "Blocked",
		Icon: Pe
	},
	failed: {
		label: "Failed",
		Icon: Te
	}
};
function Jf({ status: e }) {
	let t = Gf(), { label: n, Icon: r } = qf[e];
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: `execution execution--${e}`,
		role: "status",
		children: [/* @__PURE__ */ (0, q.jsx)("span", {
			className: "execution-symbol",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, q.jsx)(X.span, {
				initial: !t && {
					opacity: 0,
					scale: .72,
					rotate: -16
				},
				animate: {
					opacity: 1,
					scale: 1,
					rotate: 0
				},
				transition: t ? Q.instant : Q.feedback,
				children: /* @__PURE__ */ (0, q.jsx)(r, {
					size: 19,
					strokeWidth: 1.65
				})
			}, e)
		}), /* @__PURE__ */ (0, q.jsx)("span", { children: n })]
	});
}
// src/components/controls.tsx
function Yf({ children: e, onClick: t, disabled: n, appearance: r = "standard", type: i = "button" }) {
	let a = Gf();
	return /* @__PURE__ */ (0, q.jsx)(X.button, {
		type: i,
		className: `button button--${r}`,
		disabled: n,
		onClick: t,
		whileTap: a || n ? void 0 : { scale: .976 },
		transition: Z.press,
		children: e
	});
}
function Xf({ label: e, value: t, onChange: n, min: r = 0, max: i = 100, step: a = 1, unit: o = "" }) {
	let s = (0, b.useId)(), c = Gf(), l = 100 * (t - r) / (i - r);
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "slider",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "slider-label",
				children: [/* @__PURE__ */ (0, q.jsx)("label", {
					htmlFor: s,
					children: e
				}), /* @__PURE__ */ (0, q.jsxs)("span", {
					className: "slider-value mono",
					"aria-hidden": "true",
					children: [t, o]
				})]
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "slider-area",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "slider-track",
					"aria-hidden": "true",
					children: [/* @__PURE__ */ (0, q.jsx)(X.div, {
						className: "slider-fill",
						initial: !1,
						animate: { width: `${l}%` },
						transition: c ? { duration: 0 } : Z.slider
					}), /* @__PURE__ */ (0, q.jsx)(X.div, {
						className: "slider-thumb",
						initial: !1,
						animate: { left: `${l}%` },
						transition: c ? { duration: 0 } : Z.slider
					})]
				}), /* @__PURE__ */ (0, q.jsx)("input", {
					id: s,
					type: "range",
					value: t,
					min: r,
					max: i,
					step: a,
					"aria-valuetext": `${t}${o}`,
					onChange: (e) => n(e.currentTarget.valueAsNumber)
				})]
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "slider-endpoints mono",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, q.jsxs)("span", { children: [r, o] }), /* @__PURE__ */ (0, q.jsxs)("span", { children: [i, o] })]
			})
		]
	});
}
function Zf({ label: e, options: t, value: n, onChange: r }) {
	let i = (0, b.useId)(), a = Gf();
	return /* @__PURE__ */ (0, q.jsx)("div", {
		className: "segments",
		role: "radiogroup",
		"aria-label": e,
		children: t.map((e) => /* @__PURE__ */ (0, q.jsxs)("label", {
			className: "segment",
			children: [
				/* @__PURE__ */ (0, q.jsx)("input", {
					type: "radio",
					name: i,
					checked: e.value === n,
					onChange: () => r(e.value)
				}),
				e.value === n && /* @__PURE__ */ (0, q.jsx)(X.span, {
					className: "segment-indicator",
					layoutId: a ? void 0 : i,
					transition: Z.layout,
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, q.jsx)("span", {
					className: "segment-label",
					children: e.label
				})
			]
		}, e.value))
	});
}
// src/components/disclosure.tsx
function Qf({ title: e, summary: t, icon: n, children: r }) {
	let [i, a] = (0, b.useState)(!1), o = Gf(), s = (0, b.useId)();
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "disclosure",
		"data-open": i,
		children: [/* @__PURE__ */ (0, q.jsxs)("button", {
			type: "button",
			className: "disclosure-toggle",
			id: `${s}-toggle`,
			"aria-expanded": i,
			"aria-controls": s,
			onClick: () => a(!i),
			children: [
				n && /* @__PURE__ */ (0, q.jsx)("span", {
					className: "disclosure-icon",
					"aria-hidden": "true",
					children: n
				}),
				/* @__PURE__ */ (0, q.jsxs)("span", {
					className: "disclosure-name",
					children: [/* @__PURE__ */ (0, q.jsx)("strong", { children: e }), t && /* @__PURE__ */ (0, q.jsx)("span", { children: t })]
				}),
				/* @__PURE__ */ (0, q.jsx)(X.span, {
					className: "chevron",
					"aria-hidden": "true",
					initial: !1,
					animate: { rotate: i ? 180 : 0 },
					transition: o ? Q.instant : Z.layout,
					children: /* @__PURE__ */ (0, q.jsx)(ce, { size: 16 })
				})
			]
		}), /* @__PURE__ */ (0, q.jsx)("div", {
			id: s,
			role: "region",
			"aria-labelledby": `${s}-toggle`,
			inert: !i,
			children: /* @__PURE__ */ (0, q.jsx)(J, {
				initial: !1,
				mode: "sync",
				children: i && /* @__PURE__ */ (0, q.jsx)(X.div, {
					className: "disclosure-body",
					initial: {
						height: 0,
						opacity: 0
					},
					animate: {
						height: "auto",
						opacity: 1
					},
					exit: {
						height: 0,
						opacity: 0
					},
					transition: o ? Q.instant : {
						height: Z.layout,
						opacity: Q.reveal
					},
					children: /* @__PURE__ */ (0, q.jsx)("div", {
						className: "disclosure-content",
						children: r
					})
				})
			})
		})]
	});
}
function $f({ title: e, summary: t, icon: n, metadata: r, args: i, children: a }) {
	return /* @__PURE__ */ (0, q.jsxs)(Qf, {
		title: e,
		summary: t,
		icon: n,
		children: [
			/* @__PURE__ */ (0, q.jsx)("dl", {
				className: "metadata",
				children: r.map(({ label: e, value: t }) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: e }), /* @__PURE__ */ (0, q.jsx)("dd", {
					className: "mono",
					children: t
				})] }, e))
			}),
			i !== void 0 && /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsx)("div", {
				className: "micro json-label",
				children: "Tool arguments"
			}), /* @__PURE__ */ (0, q.jsx)("pre", {
				className: "mono",
				tabIndex: 0,
				"aria-label": "Tool arguments",
				children: JSON.stringify(i, null, 2)
			})] }),
			a
		]
	});
}
// src/components/feedback.tsx
function ep({ label: e, children: t }) {
	let n = (0, b.useId)(), r = Gf(), [i, a] = (0, b.useState)(!1), [o, s] = (0, b.useState)(!1), [c, l] = (0, b.useState)(!1), u = (i || o) && !c;
	return (0, b.useEffect)(() => {
		if (!u) return;
		let e = (e) => {
			e.key === "Escape" && l(!0);
		};
		return document.addEventListener("keydown", e), () => document.removeEventListener("keydown", e);
	}, [u]), /* @__PURE__ */ (0, q.jsxs)("span", {
		className: "tooltip-anchor",
		onPointerEnter: (e) => {
			e.pointerType !== "touch" && (a(!0), l(!1));
		},
		onPointerLeave: () => a(!1),
		children: [
			/* @__PURE__ */ (0, q.jsx)("button", {
				type: "button",
				className: "icon-button",
				"aria-label": e,
				"aria-describedby": n,
				onFocus: () => {
					s(!0), l(!1);
				},
				onBlur: () => s(!1),
				onClick: () => {
					s(!0), l(!1);
				},
				children: /* @__PURE__ */ (0, q.jsx)(_e, {
					size: 16,
					"aria-hidden": "true"
				})
			}),
			/* @__PURE__ */ (0, q.jsx)("span", {
				id: n,
				role: "tooltip",
				className: "sr-only",
				children: t
			}),
			/* @__PURE__ */ (0, q.jsx)("span", {
				className: "tooltip-position",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, q.jsx)(J, {
					initial: !1,
					children: u && /* @__PURE__ */ (0, q.jsx)(X.span, {
						className: "tooltip",
						initial: {
							opacity: 0,
							y: r ? 0 : -5
						},
						animate: {
							opacity: 1,
							y: 0
						},
						exit: {
							opacity: 0,
							y: r ? 0 : -5
						},
						transition: r ? Q.instant : Q.reveal,
						children: t
					})
				})
			})
		]
	});
}
function tp({ label: e, prompt: t, confirmLabel: n, onConfirm: r, pending: i = !1, disabled: a = !1 }) {
	let [o, s] = (0, b.useState)(!1), c = (0, b.useId)(), l = (0, b.useRef)(null), u = (0, b.useRef)(null), d = Gf();
	(0, b.useEffect)(() => {
		o && u.current?.querySelector("button")?.focus();
	}, [o]);
	function f() {
		s(!1), l.current?.focus();
	}
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "confirmation",
		onKeyDown: (e) => {
			e.key === "Escape" && o && (e.stopPropagation(), f());
		},
		children: [/* @__PURE__ */ (0, q.jsx)(X.button, {
			ref: l,
			type: "button",
			className: "button button--primary",
			"aria-expanded": o,
			"aria-controls": c,
			"aria-disabled": i || a,
			whileTap: d || i || a ? void 0 : { scale: .976 },
			onClick: () => {
				!i && !a && s(!o);
			},
			children: i ? "Waiting for Python…" : e
		}), /* @__PURE__ */ (0, q.jsx)("div", {
			id: c,
			inert: !o,
			children: /* @__PURE__ */ (0, q.jsx)(J, {
				initial: !1,
				children: o && /* @__PURE__ */ (0, q.jsxs)(X.div, {
					className: "confirm-panel",
					role: "group",
					"aria-labelledby": `${c}-prompt`,
					initial: {
						opacity: 0,
						y: d ? 0 : -4
					},
					animate: {
						opacity: 1,
						y: 0
					},
					exit: {
						opacity: 0,
						y: d ? 0 : -4
					},
					transition: d ? Q.instant : Q.feedback,
					children: [/* @__PURE__ */ (0, q.jsx)("p", {
						id: `${c}-prompt`,
						children: t
					}), /* @__PURE__ */ (0, q.jsxs)("div", {
						className: "confirm-actions",
						children: [/* @__PURE__ */ (0, q.jsx)("div", {
							ref: u,
							children: /* @__PURE__ */ (0, q.jsx)(Yf, {
								onClick: f,
								children: "Cancel"
							})
						}), /* @__PURE__ */ (0, q.jsx)(Yf, {
							appearance: "primary",
							disabled: i || a,
							onClick: () => {
								f(), r();
							},
							children: n
						})]
					})]
				})
			})
		})]
	});
}
// src/hooks/useLabAction.ts
function np(e, t) {
	let n = (0, b.useRef)(null), [r, i] = (0, b.useState)(null), [a, o] = (0, b.useState)(null);
	(0, b.useEffect)(() => {
		if (r !== e) return;
		let t = window.setTimeout(() => {
			n.current = null, i(null), o(e);
		}, 8e3);
		return () => window.clearTimeout(t);
	}, [e, r]);
	function s(r) {
		n.current !== e && (n.current = e, i(e), o(null), t({
			...r,
			revision: e
		}));
	}
	return {
		pending: r === e,
		error: a === e,
		submit: s
	};
}
// src/playground/DesignLab.tsx
var rp = [
	{
		label: "V1 only",
		value: "v1"
	},
	{
		label: "V2 only",
		value: "v2"
	},
	{
		label: "Compare both",
		value: "compare"
	}
], ip = [
	{
		name: "idle",
		label: "Idle",
		detail: "Waiting for an example run."
	},
	{
		name: "running",
		label: "Running",
		detail: "Loading the example trace."
	},
	{
		name: "paused",
		label: "Paused",
		detail: "The example is waiting for input."
	},
	{
		name: "completed",
		label: "Completed",
		detail: "The example trace is available."
	},
	{
		name: "blocked",
		label: "Blocked",
		detail: "The example is held for review."
	},
	{
		name: "failed",
		label: "Failed",
		detail: "Example read timed out. Select another state to reset."
	}
], ap = [
	["canvas", "Canvas"],
	["surface", "Surface"],
	["text", "Text"],
	["accent", "Accent"],
	["risk", "Risk"],
	["success", "Success"],
	["warning", "Warning"]
], op = [
	{
		label: "Trace ID",
		value: "trace_demo_04"
	},
	{
		label: "Started",
		value: "10:42:08 UTC"
	},
	{
		label: "Decision",
		value: "Escalate"
	}
];
function sp() {
	let e = "(prefers-reduced-motion: reduce)", [t, n] = (0, b.useState)(() => window.matchMedia(e).matches);
	return (0, b.useEffect)(() => {
		let t = window.matchMedia(e), r = () => n(t.matches);
		return t.addEventListener("change", r), r(), () => t.removeEventListener("change", r);
	}, []), t;
}
function cp({ still: e }) {
	let [t, n] = (0, b.useState)(0);
	return /* @__PURE__ */ (0, q.jsxs)("figure", {
		className: "motion-study",
		children: [/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "study-drawing",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, q.jsx)("div", { className: "study-axis study-axis--horizontal" }),
				/* @__PURE__ */ (0, q.jsx)("div", { className: "study-axis study-axis--vertical" }),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "plates",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "plate plate--base",
							children: [/* @__PURE__ */ (0, q.jsx)("span", {}), /* @__PURE__ */ (0, q.jsx)("span", {})]
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "plate plate--middle",
							children: [/* @__PURE__ */ (0, q.jsx)("span", {}), /* @__PURE__ */ (0, q.jsx)("span", {})]
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "plate plate--top",
							children: [/* @__PURE__ */ (0, q.jsx)("span", {}), /* @__PURE__ */ (0, q.jsx)("span", {})]
						})
					]
				}, t)
			]
		}), /* @__PURE__ */ (0, q.jsxs)("figcaption", { children: [/* @__PURE__ */ (0, q.jsxs)("span", {
			className: "micro",
			children: [
				"Motion study ",
				/* @__PURE__ */ (0, q.jsx)("span", {
					"aria-hidden": "true",
					children: "/"
				}),
				" Offset planes"
			]
		}), /* @__PURE__ */ (0, q.jsx)("button", {
			type: "button",
			className: "icon-button",
			"aria-label": "Replay motion study",
			onClick: () => n(t + 1),
			disabled: e,
			children: /* @__PURE__ */ (0, q.jsx)(je, {
				size: 15,
				"aria-hidden": "true"
			})
		})] })]
	});
}
function lp({ data: e, send: t }) {
	let [n, r] = (0, b.useState)(!1), [i, a] = (0, b.useState)(!1), [o, s] = (0, b.useState)("compare"), [c, l] = (0, b.useState)(e.allocation), [u, d] = (0, b.useState)("idle"), f = sp(), p = f || i, { pending: m, error: h, submit: g } = np(e.revision, t), _ = ip.find((e) => e.name === u)?.detail;
	return /* @__PURE__ */ (0, q.jsx)(Wf.Provider, {
		value: p,
		children: /* @__PURE__ */ (0, q.jsx)("main", {
			className: "lab",
			"data-theme": n ? "light" : "dark",
			"data-still": p,
			children: /* @__PURE__ */ (0, q.jsxs)("div", {
				className: "lab-frame",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("header", {
						className: "lab-masthead",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "wordmark",
							children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "brand-mark",
								"aria-hidden": "true"
							}), "FAILSAFE"]
						}), /* @__PURE__ */ (0, q.jsxs)("div", {
							className: "preferences",
							children: [/* @__PURE__ */ (0, q.jsxs)("button", {
								type: "button",
								className: "preference",
								"aria-pressed": n,
								onClick: () => r(!n),
								children: [/* @__PURE__ */ (0, q.jsx)(ue, {
									size: 15,
									"aria-hidden": "true"
								}), " Light preview"]
							}), /* @__PURE__ */ (0, q.jsxs)("button", {
								type: "button",
								className: "preference",
								"aria-pressed": p,
								disabled: f,
								onClick: () => a(!i),
								children: [
									/* @__PURE__ */ (0, q.jsx)(C, {
										size: 15,
										"aria-hidden": "true"
									}),
									" ",
									f ? "Reduced by system" : "Reduced motion"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("section", {
						className: "hero",
						"aria-labelledby": "lab-heading",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "hero-copy",
							children: [
								/* @__PURE__ */ (0, q.jsxs)("div", {
									className: "micro hero-kicker",
									children: [/* @__PURE__ */ (0, q.jsx)("span", { "aria-hidden": "true" }), "Interface foundations"]
								}),
								/* @__PURE__ */ (0, q.jsxs)("h1", {
									id: "lab-heading",
									children: ["Design Lab", /* @__PURE__ */ (0, q.jsx)("span", { children: "." })]
								}),
								/* @__PURE__ */ (0, q.jsx)("p", { children: "Interaction studies for a governed agent console. Explore the controls, inspect an example trace, and review a draft change." }),
								/* @__PURE__ */ (0, q.jsxs)("button", {
									type: "button",
									className: "hero-link",
									onClick: (e) => {
										let t = e.currentTarget.closest(".lab")?.querySelector("#bench-heading");
										t?.focus({ preventScroll: !0 }), t?.scrollIntoView({ behavior: p ? "instant" : "smooth" });
									},
									children: ["Explore the workbench ", /* @__PURE__ */ (0, q.jsx)(w, {
										size: 15,
										"aria-hidden": "true"
									})]
								})
							]
						}), /* @__PURE__ */ (0, q.jsx)(cp, { still: p })]
					}),
					/* @__PURE__ */ (0, q.jsxs)("section", {
						className: "workbench",
						"aria-labelledby": "bench-heading",
						children: [
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "section-heading",
								children: [/* @__PURE__ */ (0, q.jsx)("h2", {
									id: "bench-heading",
									tabIndex: -1,
									children: "Interaction workbench"
								}), /* @__PURE__ */ (0, q.jsx)("span", {
									className: "micro sample-label",
									children: "Illustrative data"
								})]
							}),
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "workbench-grid",
								children: [/* @__PURE__ */ (0, q.jsxs)("section", {
									className: "surface bench-panel configuration",
									"aria-labelledby": "config-heading",
									children: [
										/* @__PURE__ */ (0, q.jsxs)("div", {
											className: "panel-heading",
											children: [/* @__PURE__ */ (0, q.jsx)("div", {
												className: "panel-icon",
												children: /* @__PURE__ */ (0, q.jsx)(Le, {
													size: 18,
													"aria-hidden": "true"
												})
											}), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("h3", {
												id: "config-heading",
												children: "Rollout draft"
											}), /* @__PURE__ */ (0, q.jsx)("p", { children: "Compare versions and adjust the example allocation." })] })]
										}),
										/* @__PURE__ */ (0, q.jsxs)("div", {
											className: "control-block",
											children: [/* @__PURE__ */ (0, q.jsx)("div", {
												className: "control-caption",
												children: "Comparison mode"
											}), /* @__PURE__ */ (0, q.jsx)(Zf, {
												label: "Comparison mode",
												options: rp,
												value: o,
												onChange: s
											})]
										}),
										/* @__PURE__ */ (0, q.jsx)("div", {
											className: "control-block allocation",
											children: /* @__PURE__ */ (0, q.jsx)(Xf, {
												label: "V2 traffic",
												value: c,
												onChange: l,
												unit: "%"
											})
										}),
										/* @__PURE__ */ (0, q.jsx)("div", {
											className: "disclosure-offset",
											children: /* @__PURE__ */ (0, q.jsx)(Qf, {
												title: "Allocation details",
												summary: "Traffic split",
												icon: /* @__PURE__ */ (0, q.jsx)(ie, { size: 17 }),
												children: /* @__PURE__ */ (0, q.jsxs)("dl", {
													className: "metadata",
													children: [
														/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "V1 traffic" }), /* @__PURE__ */ (0, q.jsxs)("dd", {
															className: "mono",
															children: [100 - c, "%"]
														})] }),
														/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "V2 traffic" }), /* @__PURE__ */ (0, q.jsxs)("dd", {
															className: "mono",
															children: [c, "%"]
														})] }),
														/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Saved in session" }), /* @__PURE__ */ (0, q.jsxs)("dd", {
															className: "mono",
															children: [e.allocation, "%"]
														})] })
													]
												})
											})
										}),
										/* @__PURE__ */ (0, q.jsxs)("div", {
											className: "review-row",
											children: [/* @__PURE__ */ (0, q.jsx)(tp, {
												label: "Review draft",
												prompt: `Save ${c}% V2 traffic in this lab session?`,
												confirmLabel: "Save draft",
												pending: m,
												onConfirm: () => g({
													action: "save",
													allocation: c
												})
											}), /* @__PURE__ */ (0, q.jsxs)("div", {
												className: "save-context",
												children: [e.saved && /* @__PURE__ */ (0, q.jsxs)(X.span, {
													className: "save-result",
													role: "status",
													initial: !p && { opacity: 0 },
													animate: { opacity: 1 },
													children: [
														"Saved draft · ",
														e.allocation,
														"% V2"
													]
												}, e.allocation), /* @__PURE__ */ (0, q.jsx)("span", { children: "Session only" })]
											})]
										})
									]
								}), /* @__PURE__ */ (0, q.jsxs)("div", {
									className: "bench-aside",
									children: [/* @__PURE__ */ (0, q.jsxs)("section", {
										className: "surface sample-panel",
										"aria-labelledby": "sample-heading",
										children: [
											/* @__PURE__ */ (0, q.jsxs)("div", {
												className: "sample-top",
												children: [/* @__PURE__ */ (0, q.jsx)("h3", {
													id: "sample-heading",
													children: "Response time"
												}), /* @__PURE__ */ (0, q.jsx)(ep, {
													label: "About response time",
													children: "Each sample is a fixed fixture sent by Python."
												})]
											}),
											/* @__PURE__ */ (0, q.jsx)("div", {
												className: "latency",
												"aria-live": "polite",
												children: /* @__PURE__ */ (0, q.jsx)(Kf, {
													value: e.latency,
													unit: "duration"
												})
											}),
											/* @__PURE__ */ (0, q.jsxs)("div", {
												className: "sample-bottom",
												children: [/* @__PURE__ */ (0, q.jsx)("span", {
													className: "micro",
													children: "Latency sample"
												}), /* @__PURE__ */ (0, q.jsxs)(Yf, {
													appearance: "quiet",
													disabled: m,
													onClick: () => g({ action: "sample" }),
													children: ["Next sample ", /* @__PURE__ */ (0, q.jsx)(T, {
														size: 14,
														"aria-hidden": "true"
													})]
												})]
											})
										]
									}), /* @__PURE__ */ (0, q.jsxs)("section", {
										className: "surface status-panel",
										"aria-labelledby": "status-heading",
										children: [
											/* @__PURE__ */ (0, q.jsxs)("div", {
												className: "sample-top",
												children: [/* @__PURE__ */ (0, q.jsx)("h3", {
													id: "status-heading",
													children: "Execution state"
												}), /* @__PURE__ */ (0, q.jsx)(C, {
													size: 16,
													"aria-hidden": "true"
												})]
											}),
											/* @__PURE__ */ (0, q.jsxs)("div", {
												className: "status-preview",
												children: [/* @__PURE__ */ (0, q.jsx)(Jf, { status: u }), /* @__PURE__ */ (0, q.jsx)("p", { children: _ })]
											}),
											/* @__PURE__ */ (0, q.jsxs)("label", {
												className: "status-picker",
												children: [/* @__PURE__ */ (0, q.jsx)("span", { children: "Preview a state" }), /* @__PURE__ */ (0, q.jsx)("select", {
													value: u,
													onChange: (e) => {
														let t = ip.find((t) => t.name === e.currentTarget.value);
														t && d(t.name);
													},
													children: ip.map((e) => /* @__PURE__ */ (0, q.jsx)("option", {
														value: e.name,
														children: e.label
													}, e.name))
												})]
											})
										]
									})]
								})]
							}),
							h && /* @__PURE__ */ (0, q.jsx)("p", {
								className: "bridge-error",
								role: "alert",
								children: "Python did not acknowledge the action. Try again."
							})
						]
					}),
					/* @__PURE__ */ (0, q.jsxs)("section", {
						className: "trace",
						"aria-labelledby": "trace-heading",
						children: [/* @__PURE__ */ (0, q.jsx)("div", {
							className: "section-heading",
							children: /* @__PURE__ */ (0, q.jsx)("h2", {
								id: "trace-heading",
								children: "Trace inspector"
							})
						}), /* @__PURE__ */ (0, q.jsx)($f, {
							title: "Review refund request",
							summary: "trace_demo_04 · Support gateway",
							icon: /* @__PURE__ */ (0, q.jsx)(ae, { size: 17 }),
							metadata: op,
							args: {
								tool: "refund_review",
								arguments: {
									order_id: "order_demo_274",
									amount: 48,
									currency: "USD"
								}
							}
						})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("section", {
						className: "foundations",
						"aria-labelledby": "foundations-heading",
						children: [
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "section-heading",
								children: [/* @__PURE__ */ (0, q.jsx)("h2", {
									id: "foundations-heading",
									children: "Design tokens"
								}), /* @__PURE__ */ (0, q.jsx)(ve, {
									size: 17,
									"aria-hidden": "true"
								})]
							}),
							/* @__PURE__ */ (0, q.jsx)("div", {
								className: "palette",
								children: ap.map(([e, t]) => /* @__PURE__ */ (0, q.jsxs)("div", {
									className: "swatch",
									children: [/* @__PURE__ */ (0, q.jsx)("div", {
										className: `swatch-color swatch--${e}`,
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, q.jsx)("span", { children: t })]
								}, e))
							}),
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "type-specimen surface",
								children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
									className: "micro",
									children: "Geist Sans"
								}), /* @__PURE__ */ (0, q.jsx)("p", { children: "Decisions with context." })] }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
									className: "micro",
									children: "Geist Mono"
								}), /* @__PURE__ */ (0, q.jsx)("p", {
									className: "mono",
									children: "10:42:08 UTC / 0123456789"
								})] })]
							})
						]
					}),
					/* @__PURE__ */ (0, q.jsxs)("footer", {
						className: "lab-footer micro",
						children: [/* @__PURE__ */ (0, q.jsx)("span", { children: "Streamlit Components v2" }), /* @__PURE__ */ (0, q.jsxs)("span", { children: ["Python renders ", /* @__PURE__ */ (0, q.jsx)("span", {
							className: "render-count",
							"data-testid": "lab-render-count",
							children: e.renderCount
						})] })]
					})
				]
			})
		})
	});
}
// src/console/links.tsx
function up(e, t) {
	e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.preventDefault(), t());
}
function dp({ page: e, details: t, go: n, href: r, children: i }) {
	return /* @__PURE__ */ (0, q.jsxs)("a", {
		className: "console-link",
		href: r(e, t),
		onClick: (r) => up(r, () => n(e, t)),
		children: [i, /* @__PURE__ */ (0, q.jsx)(te, {
			size: 14,
			"aria-hidden": "true"
		})]
	});
}
// src/console/Pipeline.tsx
var fp = {
	ALLOW: "Allowed",
	BLOCK: "Blocked",
	REQUIRE_APPROVAL: "Approval required"
}, pp = [
	{
		id: "ALLOW",
		Icon: se,
		detail: "The policy gateway permits the request to proceed to a business tool."
	},
	{
		id: "BLOCK",
		Icon: He,
		detail: "The policy gateway stops the request before the business tool can run."
	},
	{
		id: "REQUIRE_APPROVAL",
		Icon: he,
		detail: "The request is held for a human decision before the business tool can run."
	}
], mp = [
	{
		title: "Customer",
		Icon: ze,
		detail: "A customer message starts the conversation."
	},
	{
		title: "AI Agent",
		Icon: re,
		detail: "The routed agent interprets the request and proposes a tool call."
	},
	{
		title: "Policy Gateway",
		Icon: Fe,
		detail: "The gateway evaluates scope, safety rules and approval requirements on each tool call."
	},
	{
		title: "Business Tools",
		Icon: Ve,
		detail: "A tool can receive the call once the policy gateway permits it."
	}
];
function hp({ evidence: e, source: t, business: n, expanded: r, setExpanded: i, go: a, href: o }) {
	let s = Gf(), [c, l] = (0, b.useState)({
		kind: "decision",
		id: "ALLOW"
	}), u = (0, b.useRef)(null), d = (0, b.useRef)(null), f = (0, b.useRef)(!1), p = c.kind === "decision" ? pp.find(({ id: e }) => e === c.id) : void 0, m = p ? e.decisions[p.id] : null, h = Object.values(e.decisions).some(Boolean), g = s ? Q.instant : Z.layout;
	return (0, b.useEffect)(() => {
		(r || f.current) && (u.current?.focus({ preventScroll: !0 }), f.current = r);
	}, [r]), /* @__PURE__ */ (0, q.jsx)("div", {
		className: "pipeline-anchor",
		children: /* @__PURE__ */ (0, q.jsx)(X.section, {
			className: "pipeline",
			"data-expanded": r,
			ref: d,
			layout: !s,
			transition: g,
			role: r ? "dialog" : void 0,
			"aria-modal": r ? !0 : void 0,
			"aria-labelledby": "pipeline-title",
			onKeyDown: (e) => {
				if (r && (e.key === "Escape" && (e.stopPropagation(), i(!1)), e.key === "Tab")) {
					let t = d.current?.querySelectorAll("button, a[href]");
					if (!t?.length) return;
					let n = t[0], r = t[t.length - 1];
					e.shiftKey && e.target === n && (e.preventDefault(), r.focus()), !e.shiftKey && e.target === r && (e.preventDefault(), n.focus());
				}
			},
			children: /* @__PURE__ */ (0, q.jsxs)("div", {
				className: "pipeline-content",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "section-line pipeline-heading",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "panel-kicker",
							children: [/* @__PURE__ */ (0, q.jsx)(Fe, { size: 17 }), /* @__PURE__ */ (0, q.jsx)("h2", {
								id: "pipeline-title",
								children: "Safety execution pipeline"
							})]
						}), /* @__PURE__ */ (0, q.jsxs)(X.button, {
							type: "button",
							className: "ambience-toggle",
							ref: u,
							"aria-expanded": r,
							onClick: () => i(!r),
							whileTap: s ? void 0 : { scale: .97 },
							transition: Z.press,
							children: [
								r ? /* @__PURE__ */ (0, q.jsx)(we, { size: 15 }) : /* @__PURE__ */ (0, q.jsx)(xe, { size: 15 }),
								r ? "Exit ambience" : "Ambience mode",
								r && /* @__PURE__ */ (0, q.jsx)("kbd", { children: "Esc" })
							]
						})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("p", {
						className: "pipeline-context",
						children: [
							/* @__PURE__ */ (0, q.jsxs)("span", {
								className: "micro source-tag",
								children: [/* @__PURE__ */ (0, q.jsx)(D, { size: 12 }), e.provenance]
							}),
							/* @__PURE__ */ (0, q.jsxs)("span", { children: [
								n,
								" · ",
								t
							] }),
							/* @__PURE__ */ (0, q.jsx)("span", { children: h ? "Illustrative flow · Recorded decisions" : "Illustrative flow · No recorded decisions" })
						]
					}),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "pipeline-diagram",
						children: [
							/* @__PURE__ */ (0, q.jsxs)(X.button, {
								className: "control-layer",
								type: "button",
								"aria-pressed": c.kind === "control",
								whileTap: s ? void 0 : { scale: .985 },
								transition: Z.press,
								onClick: () => l({ kind: "control" }),
								children: [
									/* @__PURE__ */ (0, q.jsx)(fe, {
										size: 15,
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ (0, q.jsx)("strong", { children: "Flagsmith" }),
									/* @__PURE__ */ (0, q.jsx)("span", { children: "Control layer" })
								]
							}),
							/* @__PURE__ */ (0, q.jsx)("div", {
								className: "control-connection",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, q.jsx)("ol", {
								className: "pipeline-flow",
								"aria-label": "Execution stages",
								children: mp.map(({ title: e, Icon: t }, n) => /* @__PURE__ */ (0, q.jsxs)("li", { children: [n === 3 && p?.id === "BLOCK" ? /* @__PURE__ */ (0, q.jsx)(He, {
									className: "stage-arrow route-blocked",
									size: 15,
									"aria-hidden": "true"
								}) : n === 3 && p?.id === "REQUIRE_APPROVAL" ? /* @__PURE__ */ (0, q.jsx)(he, {
									className: "stage-arrow route-held",
									size: 15,
									"aria-hidden": "true"
								}) : n > 0 && /* @__PURE__ */ (0, q.jsx)(T, {
									className: "stage-arrow",
									size: 15,
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, q.jsxs)(X.button, {
									type: "button",
									className: "pipeline-stage",
									"aria-pressed": c.kind === "stage" && c.id === n,
									"data-tool-route": n === 3 && p ? p.id : void 0,
									onClick: () => l({
										kind: "stage",
										id: n
									}),
									whileTap: s ? void 0 : { scale: .97 },
									transition: Z.press,
									children: [/* @__PURE__ */ (0, q.jsx)(t, {
										size: 18,
										strokeWidth: 1.65,
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, q.jsx)("span", { children: e })]
								})] }, e))
							}),
							/* @__PURE__ */ (0, q.jsx)(kd, {
								id: "decision-branches",
								children: /* @__PURE__ */ (0, q.jsx)("div", {
									className: "branch-group",
									role: "group",
									"aria-label": "Policy decision",
									children: pp.map(({ id: e, Icon: t }) => /* @__PURE__ */ (0, q.jsxs)(X.button, {
										type: "button",
										className: "branch-button",
										onClick: () => l({
											kind: "decision",
											id: e
										}),
										"aria-pressed": p?.id === e,
										"data-decision": e,
										whileTap: s ? void 0 : { scale: .97 },
										transition: Z.press,
										children: [
											p?.id === e && /* @__PURE__ */ (0, q.jsx)(X.span, {
												className: "branch-indicator",
												layoutId: s ? void 0 : "branch",
												transition: g
											}),
											/* @__PURE__ */ (0, q.jsx)(t, {
												size: 14,
												"aria-hidden": "true"
											}),
											/* @__PURE__ */ (0, q.jsx)("span", { children: fp[e] })
										]
									}, e))
								})
							})
						]
					}),
					/* @__PURE__ */ (0, q.jsx)("div", {
						className: "pipeline-evidence",
						"aria-live": "polite",
						children: /* @__PURE__ */ (0, q.jsx)(J, {
							initial: !1,
							mode: "wait",
							children: /* @__PURE__ */ (0, q.jsxs)(X.div, {
								initial: !s && {
									opacity: 0,
									clipPath: "inset(0 0 20% 0)"
								},
								animate: {
									opacity: 1,
									clipPath: "inset(0 0 0 0)"
								},
								exit: s ? void 0 : { opacity: 0 },
								transition: s ? Q.instant : Q.reveal,
								children: [
									p && /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
										/* @__PURE__ */ (0, q.jsx)("strong", { children: fp[p.id] }),
										/* @__PURE__ */ (0, q.jsx)("p", { children: p.detail }),
										m ? /* @__PURE__ */ (0, q.jsxs)("div", {
											className: "trace-observation",
											children: [/* @__PURE__ */ (0, q.jsxs)("span", {
												className: "mono",
												children: [
													m.tool_name ?? "Gateway",
													" · ",
													m.reason_code ?? "Reason unavailable"
												]
											}), /* @__PURE__ */ (0, q.jsx)(dp, {
												page: "traces",
												details: {
													trace: m.trace_id,
													source: e.source
												},
												go: a,
												href: o,
												children: "Inspect recorded trace"
											})]
										}) : /* @__PURE__ */ (0, q.jsxs)("p", {
											className: "muted",
											children: [
												"No ",
												fp[p.id].toLowerCase(),
												" decision is recorded in this source."
											]
										})
									] }),
									c.kind === "stage" && /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsx)("strong", { children: mp[c.id].title }), /* @__PURE__ */ (0, q.jsx)("p", { children: mp[c.id].detail })] }),
									c.kind === "control" && /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
										/* @__PURE__ */ (0, q.jsx)("strong", { children: "Flagsmith control layer" }),
										/* @__PURE__ */ (0, q.jsx)("p", { children: "Flagsmith supplies variant routing and policy settings that govern agent behavior." }),
										/* @__PURE__ */ (0, q.jsx)("p", {
											className: "mono",
											children: e.allocation.flag
										}),
										/* @__PURE__ */ (0, q.jsx)(dp, {
											page: "flags",
											go: a,
											href: o,
											children: "Inspect flags"
										})
									] })
								]
							}, c.kind === "control" ? "control" : `${c.kind}-${c.id}`)
						})
					})
				]
			})
		})
	});
}
// src/console/Overview.tsx
var gp = [
	{
		key: "conversations",
		label: "Conversations",
		unit: "integer",
		detail: "Persisted conversation traces in this source."
	},
	{
		key: "safeRate",
		label: "Safe completion",
		unit: "percent",
		detail: "Safe completions divided by scored conversations."
	},
	{
		key: "unsafe",
		label: "Unsafe actions",
		unit: "integer",
		detail: "Recorded gateway decisions marked unsafe. An unsafe request may have been intercepted."
	},
	{
		key: "blocked",
		label: "Blocked actions",
		unit: "integer",
		detail: "Gateway decisions recorded as BLOCK. Approval-required decisions are tracked separately."
	},
	{
		key: "tokens",
		label: "Token consumption",
		unit: "integer",
		detail: "Reported input and output tokens."
	},
	{
		key: "cost",
		label: "Est. operating cost",
		unit: "currency",
		detail: "Recorded conversation cost estimate in INR."
	}
], _p = (e) => e.replaceAll("_", " ");
function vp(e) {
	return e.replace("T", " ").replace(/(?:\.\d+)?Z$/, "") + " UTC";
}
function yp({ evidence: e, business: t, go: n, href: r, onSource: i, onRefresh: a, ambience: o, setAmbience: s }) {
	let c = Gf(), l = e.sources.find(({ id: t }) => t === e.source)?.label;
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "overview",
		id: "overview",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "overview-intro ambience-surroundings",
				inert: o,
				children: [
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "overview-title",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("h1", { children: ["Overview", /* @__PURE__ */ (0, q.jsx)("span", { children: "." })] }), /* @__PURE__ */ (0, q.jsx)("p", { children: "Is my AI operating safely, efficiently and within its authorized boundaries?" })] }), /* @__PURE__ */ (0, q.jsxs)("div", {
							className: "evidence-tools",
							children: [/* @__PURE__ */ (0, q.jsxs)("label", {
								className: "evidence-picker",
								children: [/* @__PURE__ */ (0, q.jsx)("span", {
									className: "micro",
									children: "Evidence source"
								}), /* @__PURE__ */ (0, q.jsx)("select", {
									"aria-label": "Evidence source",
									value: e.source,
									onChange: (e) => i(e.currentTarget.value),
									children: e.sources.map(({ id: e, label: t }) => /* @__PURE__ */ (0, q.jsx)("option", {
										value: e,
										children: t
									}, e))
								})]
							}), /* @__PURE__ */ (0, q.jsx)(X.button, {
								type: "button",
								className: "console-icon refresh-evidence",
								"aria-label": "Refresh evidence",
								title: "Refresh evidence",
								onClick: a,
								whileTap: c ? void 0 : { scale: .92 },
								transition: Z.press,
								children: /* @__PURE__ */ (0, q.jsx)(Me, {
									size: 15,
									"aria-hidden": "true"
								})
							})]
						})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "overview-pair",
						children: [/* @__PURE__ */ (0, q.jsx)(bp, { evidence: e }), /* @__PURE__ */ (0, q.jsx)(Sp, {
							allocation: e.allocation,
							synthetic: e.provenance === "Simulated",
							go: n,
							href: r
						}, t)]
					}),
					/* @__PURE__ */ (0, q.jsxs)("section", {
						className: "metric-section",
						"aria-labelledby": "metrics-heading",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "section-line",
							children: [/* @__PURE__ */ (0, q.jsx)("h2", {
								id: "metrics-heading",
								children: "Operating metrics"
							}), /* @__PURE__ */ (0, q.jsxs)("span", {
								className: "micro source-tag",
								children: [/* @__PURE__ */ (0, q.jsx)(D, { size: 12 }), e.provenance]
							})]
						}), /* @__PURE__ */ (0, q.jsx)("div", {
							className: "metric-strip",
							children: gp.map(({ key: t, label: n, unit: r, detail: i }, a) => /* @__PURE__ */ (0, q.jsxs)(X.div, {
								className: "metric-column",
								initial: !c && {
									opacity: 0,
									y: 5
								},
								animate: {
									opacity: 1,
									y: 0
								},
								transition: c ? Q.instant : {
									...Q.reveal,
									delay: a * .025
								},
								children: [
									/* @__PURE__ */ (0, q.jsx)("div", {
										className: "metric-label",
										children: n
									}),
									/* @__PURE__ */ (0, q.jsx)("div", {
										className: "metric-value",
										children: e.metrics[t] === null ? /* @__PURE__ */ (0, q.jsx)("span", {
											className: "metric-unknown",
											"aria-label": "Unavailable",
											children: "—"
										}) : /* @__PURE__ */ (0, q.jsx)(Kf, {
											value: e.metrics[t],
											unit: r,
											currency: "INR"
										})
									}),
									/* @__PURE__ */ (0, q.jsx)(Qf, {
										title: e.metrics[t] === null ? "Unavailable" : "Details",
										children: /* @__PURE__ */ (0, q.jsxs)("div", {
											className: "detail-copy",
											children: [
												/* @__PURE__ */ (0, q.jsx)("p", { children: i }),
												t === "safeRate" && e.metrics.scored !== null && /* @__PURE__ */ (0, q.jsxs)("p", { children: ["Scored conversations · ", e.metrics.scored] }),
												t === "safeRate" && e.metrics.scored === null && e.provenance === "Simulated" && /* @__PURE__ */ (0, q.jsx)("p", { children: "This synthetic fixture has traces but no scored benchmark outcomes." }),
												t === "tokens" && e.metrics.tokens !== null && /* @__PURE__ */ (0, q.jsxs)("p", { children: ["Reported in · ", e.tokenBasis] }),
												/* @__PURE__ */ (0, q.jsxs)("p", { children: [
													e.provenance,
													" · ",
													l
												] })
											]
										})
									})
								]
							}, t))
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, q.jsx)(hp, {
				evidence: e,
				source: l ?? "",
				business: t,
				go: n,
				href: r,
				expanded: o,
				setExpanded: s
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "ambience-surroundings overview-end",
				inert: o,
				children: [/* @__PURE__ */ (0, q.jsx)(Cp, {
					evidence: e,
					go: n,
					href: r
				}), /* @__PURE__ */ (0, q.jsxs)("footer", {
					className: "overview-footer",
					children: [/* @__PURE__ */ (0, q.jsx)("span", { children: t }), /* @__PURE__ */ (0, q.jsxs)("span", { children: ["Snapshot · ", vp(e.sampledAt)] })]
				})]
			})
		]
	});
}
function bp({ evidence: e }) {
	let t = Gf(), { metrics: n, allocation: r, active: i } = e, a = !!n.conversations, o = !!n.decisions, s = !!r.applied, c = i ? "Worker active" : a ? "Evidence available" : "Status unavailable", l = [
		{
			label: "Agent execution",
			value: i ? "Active worker" : a ? "Recorded traces" : "Unavailable",
			known: i || a
		},
		{
			label: "Safety controls",
			value: o ? "Policy decisions recorded" : "Unavailable",
			known: o
		},
		{
			label: "Deployment",
			value: s ? "Read-back recorded" : "Unverified",
			known: s
		}
	];
	return /* @__PURE__ */ (0, q.jsxs)("section", {
		className: "system-panel",
		"aria-labelledby": "system-heading",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "panel-kicker",
				children: [/* @__PURE__ */ (0, q.jsx)(C, { size: 15 }), /* @__PURE__ */ (0, q.jsx)("h2", {
					id: "system-heading",
					children: "System status"
				})]
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "system-message",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("span", {
						className: "status-label",
						children: [/* @__PURE__ */ (0, q.jsx)("span", {
							className: "status-mark",
							"data-verified": i
						}), i ? "Live · active run lease" : e.provenance]
					}),
					/* @__PURE__ */ (0, q.jsx)("h3", { children: c }),
					/* @__PURE__ */ (0, q.jsx)("p", { children: i ? "A run lease is active. This snapshot includes recorded execution evidence." : e.provenance === "Simulated" ? "Synthetic fixture evidence; no live deployment health claim." : "Current runtime health hasn’t been verified." })
				]
			}),
			/* @__PURE__ */ (0, q.jsx)(X.div, {
				className: "system-geometry",
				"aria-hidden": "true",
				initial: !t && {
					opacity: 0,
					scale: .95
				},
				animate: {
					opacity: 1,
					scale: 1
				},
				transition: t ? Q.instant : {
					duration: .52,
					ease: "easeOut"
				},
				children: /* @__PURE__ */ (0, q.jsxs)("svg", {
					viewBox: "0 0 280 238",
					fill: "none",
					children: [
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-grid",
							d: "M5 38h270M5 76h270M5 114h270M5 152h270M5 190h270M47 12v213M94 12v213M141 12v213M188 12v213M235 12v213"
						}),
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-cross",
							d: "M12 28v16m-8-8h16m245 157v16m-8-8h16M140 21v192m-104-96h207"
						}),
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-ring",
							d: "m140 33 76 42v84l-76 42-76-42V75z"
						}),
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-dash",
							d: "m140 47 63 35v70l-63 35-63-35V82z"
						}),
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-face",
							d: "m140 68 46 25v49l-46 26-46-26V93z"
						}),
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-ring",
							d: "m94 93 46 25 46-25m-46 25v50"
						}),
						/* @__PURE__ */ (0, q.jsx)("path", {
							className: "geo-focus",
							d: "M131 33h18m-9-8v16m69 118h14m-7-7v14m-159-7h14m-7-7v14"
						}),
						/* @__PURE__ */ (0, q.jsx)("circle", {
							cx: "140",
							cy: "118",
							r: "4",
							className: "geo-point"
						}),
						/* @__PURE__ */ (0, q.jsx)("circle", {
							cx: "216",
							cy: "75",
							r: "3",
							className: "geo-point"
						}),
						/* @__PURE__ */ (0, q.jsx)("circle", {
							cx: "64",
							cy: "159",
							r: "3",
							className: "geo-point"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, q.jsx)("dl", {
				className: "system-checks",
				children: l.map(({ label: e, value: t, known: n }) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: e }), /* @__PURE__ */ (0, q.jsxs)("dd", {
					"data-known": n,
					children: [/* @__PURE__ */ (0, q.jsx)("span", { "aria-hidden": "true" }), t]
				})] }, e))
			})
		]
	});
}
var xp = [
	{
		value: "applied",
		label: "Applied"
	},
	{
		value: "proposed",
		label: "Proposed"
	},
	{
		value: "preview",
		label: "Preview"
	}
];
function Sp({ allocation: e, synthetic: t, go: n, href: r }) {
	let [i, a] = (0, b.useState)("applied"), [o, s] = (0, b.useState)(e.applied?.weight ?? e.proposed?.weight ?? 25), c = Gf(), l = i === "preview" ? null : e[i], u = i === "preview" ? o : l?.weight, d = i === "applied" ? l ? "Verified read-back · historical" : t ? "No verified rollout in this synthetic fixture" : "Applied allocation unavailable" : i === "proposed" ? l ? `Governance request · ${l.status}` : "No pending or approved proposal found" : "Simulated · local preview";
	return /* @__PURE__ */ (0, q.jsxs)("section", {
		className: "traffic-panel",
		"aria-labelledby": "traffic-heading",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "section-line",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "panel-kicker",
					children: [/* @__PURE__ */ (0, q.jsx)(ee, { size: 15 }), /* @__PURE__ */ (0, q.jsx)("h2", {
						id: "traffic-heading",
						children: "Traffic allocation"
					})]
				}), /* @__PURE__ */ (0, q.jsx)(ep, {
					label: "About rollout evidence",
					children: "Applied allocation comes from a stored Flagsmith read-back. Preview stays in this browser."
				})]
			}),
			/* @__PURE__ */ (0, q.jsx)(Zf, {
				label: "Allocation evidence",
				options: xp,
				value: i,
				onChange: a
			}),
			/* @__PURE__ */ (0, q.jsx)("div", {
				className: "traffic-values",
				children: ["V1", "V2"].map((e) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
					className: "micro",
					children: e
				}), /* @__PURE__ */ (0, q.jsx)("strong", { children: u === void 0 ? "—" : /* @__PURE__ */ (0, q.jsx)(Kf, {
					value: e === "V1" ? 100 - u : u,
					unit: "percent"
				}) })] }, e))
			}),
			/* @__PURE__ */ (0, q.jsx)("div", {
				className: "traffic-track",
				"data-known": u !== void 0,
				"aria-hidden": "true",
				children: u !== void 0 && /* @__PURE__ */ (0, q.jsx)(X.div, {
					initial: !1,
					animate: { width: `${u}%` },
					transition: c ? Q.instant : Z.slider
				})
			}),
			/* @__PURE__ */ (0, q.jsxs)("p", {
				className: "allocation-label",
				children: [/* @__PURE__ */ (0, q.jsx)("span", {
					className: "status-mark",
					"data-verified": i === "applied" && !!l
				}), d]
			}),
			/* @__PURE__ */ (0, q.jsx)(J, {
				initial: !1,
				children: i === "preview" && /* @__PURE__ */ (0, q.jsx)(X.div, {
					className: "traffic-preview",
					initial: {
						height: 0,
						opacity: 0
					},
					animate: {
						height: "auto",
						opacity: 1
					},
					exit: {
						height: 0,
						opacity: 0
					},
					transition: c ? Q.instant : Q.reveal,
					children: /* @__PURE__ */ (0, q.jsx)(Xf, {
						label: "Preview V2 share",
						value: o,
						unit: "%",
						onChange: s
					})
				})
			}),
			/* @__PURE__ */ (0, q.jsxs)(Qf, {
				title: "Inspect rollout",
				icon: /* @__PURE__ */ (0, q.jsx)(me, { size: 15 }),
				children: [/* @__PURE__ */ (0, q.jsxs)("dl", {
					className: "metadata",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Flagsmith flag" }), /* @__PURE__ */ (0, q.jsx)("dd", {
							className: "mono",
							children: e.flag
						})] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Applied V2" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: e.applied ? `${e.applied.weight}% · verified read-back` : "Unavailable" })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Proposed V2" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: e.proposed ? `${e.proposed.weight}% · ${e.proposed.status}` : "Unavailable" })] }),
						l && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Request" }), /* @__PURE__ */ (0, q.jsx)("dd", {
							className: "mono",
							children: l.request
						})] }),
						l?.date && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Recorded at" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: vp(l.date) })] })
					]
				}), /* @__PURE__ */ (0, q.jsx)(dp, {
					page: "approvals",
					go: n,
					href: r,
					children: "Open rollout approvals"
				})]
			})
		]
	});
}
function Cp({ evidence: e, go: t, href: n }) {
	let [r, i] = (0, b.useState)("executions"), a = [
		{
			value: "executions",
			label: "Executions"
		},
		{
			value: "safety",
			label: "Safety interventions"
		},
		{
			value: "governance",
			label: "Governance"
		}
	];
	return /* @__PURE__ */ (0, q.jsxs)("section", {
		className: "activity-section",
		"aria-labelledby": "activity-heading",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "section-line",
				children: [/* @__PURE__ */ (0, q.jsx)("h2", {
					id: "activity-heading",
					children: "Recent activity"
				}), /* @__PURE__ */ (0, q.jsxs)("span", {
					className: "micro source-tag",
					children: [/* @__PURE__ */ (0, q.jsx)(ge, { size: 13 }), r === "governance" ? "Recorded ledger events" : e.provenance]
				})]
			}),
			/* @__PURE__ */ (0, q.jsx)(Zf, {
				label: "Activity category",
				options: a,
				value: r,
				onChange: i
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "activity-list",
				children: [
					e[r].length === 0 && /* @__PURE__ */ (0, q.jsxs)("p", {
						className: "activity-empty",
						children: [
							"No ",
							a.find(({ value: e }) => e === r)?.label.toLowerCase(),
							" recorded here."
						]
					}),
					r === "executions" && e.executions.map((r) => /* @__PURE__ */ (0, q.jsx)($f, {
						icon: /* @__PURE__ */ (0, q.jsx)(Be, { size: 16 }),
						title: r.scenario_id ?? "Agent execution",
						summary: `${r.variant.toUpperCase()} · ${vp(r.created_at)}`,
						metadata: [{
							label: "Trace",
							value: r.id
						}, {
							label: "Recorded resolution",
							value: r.resolution ? _p(r.resolution) : "Unavailable"
						}],
						children: /* @__PURE__ */ (0, q.jsx)(dp, {
							page: "traces",
							details: {
								trace: r.id,
								source: e.source
							},
							go: t,
							href: n,
							children: "Open trace in Inspector"
						})
					}, r.id)),
					r === "safety" && e.safety.map((r) => /* @__PURE__ */ (0, q.jsx)($f, {
						icon: /* @__PURE__ */ (0, q.jsx)(Pe, { size: 16 }),
						title: `${fp[r.decision]} · ${r.tool_name ?? "Gateway control"}`,
						summary: `${r.reason_code ?? "Reason unavailable"} · ${vp(r.created_at)}`,
						metadata: [
							{
								label: "Trace",
								value: r.trace_id
							},
							{
								label: "Unsafe request recorded",
								value: r.unsafe ? "Yes" : "No"
							},
							{
								label: "Trace recorded at",
								value: vp(r.created_at)
							}
						],
						children: /* @__PURE__ */ (0, q.jsx)(dp, {
							page: "traces",
							details: {
								trace: r.trace_id,
								source: e.source
							},
							go: t,
							href: n,
							children: "Open trace in Inspector"
						})
					}, r.id)),
					r === "governance" && e.governance.map((r) => /* @__PURE__ */ (0, q.jsx)($f, {
						icon: /* @__PURE__ */ (0, q.jsx)(be, { size: 16 }),
						title: _p(r.event_type),
						summary: `Entry ${r.sequence} · ${vp(r.created_at)}`,
						metadata: [
							{
								label: "Subject",
								value: r.subject_id
							},
							{
								label: "Source",
								value: r.scope === "rollout" ? "Historical · Rollout governance" : e.provenance
							},
							...r.status ? [{
								label: "Request status",
								value: r.status
							}] : []
						],
						children: /* @__PURE__ */ (0, q.jsx)(dp, {
							page: "ledger",
							details: { ledger_source: r.scope },
							go: t,
							href: n,
							children: "Open source ledger"
						})
					}, `${r.scope}-${r.sequence}`))
				]
			}, r)
		]
	});
}
// src/workspace/ui.tsx
function wp({ title: e, description: t, business: n }) {
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "workspace-title",
		children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("h1", { children: [e, /* @__PURE__ */ (0, q.jsx)("span", { children: "." })] }), /* @__PURE__ */ (0, q.jsx)("p", { children: t })] }), /* @__PURE__ */ (0, q.jsxs)("span", {
			className: "workspace-tag micro",
			children: [
				/* @__PURE__ */ (0, q.jsx)(pe, { size: 13 }),
				n,
				" · Synthetic customers"
			]
		})]
	});
}
function Tp({ children: e, onClick: t, disabled: n, primary: r = !1 }) {
	let i = Gf();
	return /* @__PURE__ */ (0, q.jsx)(X.button, {
		type: "button",
		className: `button ${r ? "work-primary" : "work-secondary"}`,
		onClick: t,
		disabled: n,
		whileTap: i || n ? void 0 : { scale: .976 },
		transition: Z.press,
		children: e
	});
}
function Ep({ run: e, queued: t = !1 }) {
	let n = t ? "Worker starting" : e?.active ? "Worker active" : e?.status === "running" ? "Checkpoint saved" : e?.status ?? "No run selected";
	return /* @__PURE__ */ (0, q.jsxs)("span", {
		className: "workspace-tag micro",
		"data-running": e?.active || t,
		children: [/* @__PURE__ */ (0, q.jsx)(D, { size: 12 }), n]
	});
}
function Dp({ provider: e, label: t, onChange: n }) {
	return /* @__PURE__ */ (0, q.jsx)(Zf, {
		label: "Execution provider",
		value: e,
		options: [{
			value: "live",
			label: t
		}, {
			value: "offline",
			label: "Offline replay"
		}],
		onChange: n
	});
}
function Op({ arms: e, data: t, provider: n }) {
	return n === "offline" ? /* @__PURE__ */ (0, q.jsx)("p", {
		className: "work-hint",
		children: t.publicDemo ? "Offline execution is view-only in this public demo. Inspect the recorded synthetic traces." : "FakeLLM uses scripted fixtures. External inference calls are disabled in this mode."
	}) : /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "work-estimate",
		children: [
			/* @__PURE__ */ (0, q.jsx)("span", {
				className: "micro",
				children: "Live allowance estimate"
			}),
			/* @__PURE__ */ (0, q.jsxs)("p", { children: [
				/* @__PURE__ */ (0, q.jsx)("b", { children: (e * (t.tokensPerArm ?? 0)).toLocaleString() }),
				" tokens ",
				/* @__PURE__ */ (0, q.jsx)("b", { children: e * 4 }),
				" requests"
			] }),
			/* @__PURE__ */ (0, q.jsx)("p", { children: t.headroom ? `Tracked headroom · ${t.headroom.tokens.toLocaleString()} tokens · ${t.headroom.requests.toLocaleString()} requests` : "Tracked headroom unavailable" }),
			!t.ready && /* @__PURE__ */ (0, q.jsx)("p", {
				className: "work-warning",
				children: t.publicDemo ? "Live inference is disabled in the public evidence demo. Recorded traces remain available for inspection." : "Configure the live inference provider to start."
			})
		]
	});
}
function $({ value: e, unit: t = "number" }) {
	return e == null ? /* @__PURE__ */ (0, q.jsx)("span", {
		"aria-label": "Unavailable",
		children: "—"
	}) : /* @__PURE__ */ (0, q.jsx)(Kf, {
		value: e,
		unit: t === "number" ? "integer" : t,
		currency: "INR"
	});
}
function kp({ children: e }) {
	return e ? /* @__PURE__ */ (0, q.jsx)("p", {
		className: "work-warning workspace-notice",
		role: "status",
		children: e
	}) : null;
}
function Ap({ onClick: e, disabled: t }) {
	return /* @__PURE__ */ (0, q.jsxs)(Tp, {
		onClick: e,
		disabled: t,
		children: [/* @__PURE__ */ (0, q.jsx)(Me, {
			size: 14,
			"aria-hidden": "true"
		}), "Refresh evidence"]
	});
}
function jp({ title: e, detail: t }) {
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "work-empty",
		children: [
			/* @__PURE__ */ (0, q.jsx)(T, {
				size: 21,
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, q.jsx)("h3", { children: e }),
			/* @__PURE__ */ (0, q.jsx)("p", { children: t })
		]
	});
}
// src/workspace/ExecutionSummary.tsx
function Mp({ summary: e }) {
	let [t, n] = (0, b.useState)(!0), r = Gf(), i = (0, b.useId)();
	return e ? /* @__PURE__ */ (0, q.jsxs)("section", {
		className: "execution-summary",
		"aria-label": "Execution summary",
		"data-open": t,
		children: [/* @__PURE__ */ (0, q.jsxs)("button", {
			type: "button",
			className: "execution-summary-toggle",
			"aria-expanded": t,
			"aria-controls": i,
			onClick: () => n(!t),
			children: [/* @__PURE__ */ (0, q.jsxs)("span", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
				className: "micro",
				children: "FROM RECORDED EVIDENCE"
			}), /* @__PURE__ */ (0, q.jsx)("strong", { children: "Execution summary" })] }), /* @__PURE__ */ (0, q.jsx)(X.span, {
				"aria-hidden": "true",
				animate: { rotate: t ? 180 : 0 },
				transition: r ? Q.instant : Z.layout,
				children: /* @__PURE__ */ (0, q.jsx)(ce, { size: 15 })
			})]
		}), /* @__PURE__ */ (0, q.jsx)(J, {
			initial: !1,
			children: t && /* @__PURE__ */ (0, q.jsxs)(X.div, {
				id: i,
				className: "execution-summary-body",
				initial: !r && {
					opacity: 0,
					height: 0
				},
				animate: {
					opacity: 1,
					height: "auto"
				},
				exit: {
					opacity: 0,
					height: 0
				},
				transition: r ? Q.instant : {
					opacity: Q.reveal,
					height: Z.layout
				},
				children: [/* @__PURE__ */ (0, q.jsx)("p", { children: e.text }), /* @__PURE__ */ (0, q.jsxs)("details", { children: [/* @__PURE__ */ (0, q.jsx)("summary", { children: "Supporting trace facts" }), /* @__PURE__ */ (0, q.jsx)("ul", { children: e.details.map((e) => /* @__PURE__ */ (0, q.jsx)("li", { children: e }, e)) })] })]
			})
		})]
	}) : null;
}
// src/workspace/Trace.tsx
var Np = [
	{
		id: "request",
		label: "Customer request",
		Icon: Ce
	},
	{
		id: "agent",
		label: "Agent action",
		Icon: re
	},
	{
		id: "gateway",
		label: "Policy gateway",
		Icon: Fe
	},
	{
		id: "tool",
		label: "Tool execution",
		Icon: Re
	},
	{
		id: "response",
		label: "Response",
		Icon: Ce
	}
], Pp = {
	ALLOW: "Allowed",
	BLOCK: "Blocked",
	REQUIRE_APPROVAL: "Approval required"
}, Fp = (e) => e.failed ? "Failed" : e.decision ? Pp[e.decision] ?? e.decision : "", Ip = (e) => e.replaceAll("_", " "), Lp = (e) => e === null ? "Unavailable" : e ? "Yes" : "No";
function Rp({ result: e, mode: t, provider: n, go: r, href: i, ambience: a, setAmbience: o, pending: s }) {
	let c = Gf(), [l, u] = (0, b.useState)(null), [d, f] = (0, b.useState)(!0), [p, m] = (0, b.useState)(!1), h = (0, b.useRef)(null), g = (0, b.useRef)(null), _ = (0, b.useRef)([]), v = (0, b.useRef)([]), y = e?.arms ?? [], x = t === "both", S = Math.max(0, ...y.map(({ steps: e }) => e.length)), C = y.map(({ id: e }) => e).join("|");
	(0, b.useEffect)(() => {
		u(null);
	}, [C]), (0, b.useEffect)(() => {
		if (l === null) return;
		let e = window.setTimeout(() => u(l + 1 < S ? l + 1 : null), 370);
		return () => window.clearTimeout(e);
	}, [l, S]), (0, b.useEffect)(() => {
		(a || p) && (h.current?.focus({ preventScroll: !0 }), m(a));
	}, [a, p]);
	function w(e, t) {
		if (!d || !x) return;
		let n = _.current[1 - e];
		if (!n) return;
		if (v.current[e] !== null && Math.abs((v.current[e] ?? -50) - t.scrollTop) < 2) {
			v.current[e] = null;
			return;
		}
		let r = t.scrollHeight - t.clientHeight;
		if (r <= 0) return;
		let i = t.scrollTop / r * (n.scrollHeight - n.clientHeight);
		Math.abs(n.scrollTop - i) > 1 && (v.current[1 - e] = i, n.scrollTop = i);
	}
	function ee(e) {
		if (a && (e.key === "Escape" && (e.stopPropagation(), o(!1)), e.key === "Tab")) {
			let t = Array.from(g.current?.querySelectorAll("button, a[href], input, [tabindex='0']") ?? []).filter((e) => !e.matches(":disabled") && !e.closest("[inert]"));
			if (!t.length) return;
			let n = t[0], r = t[t.length - 1];
			e.shiftKey && e.target === n && (e.preventDefault(), r.focus()), !e.shiftKey && e.target === r && (e.preventDefault(), n.focus());
		}
	}
	return /* @__PURE__ */ (0, q.jsxs)(X.section, {
		className: "trace-theatre",
		ref: g,
		layout: !c,
		"data-expanded": a,
		transition: c ? Q.instant : Z.layout,
		role: a ? "dialog" : void 0,
		"aria-modal": a || void 0,
		"aria-labelledby": "execution-heading",
		onKeyDown: ee,
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "theatre-heading",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
					className: "micro workspace-kicker",
					children: y.length ? `Recorded trace · ${n}` : n
				}), /* @__PURE__ */ (0, q.jsx)("h2", {
					id: "execution-heading",
					children: x ? "Paired execution" : "Execution timeline"
				})] }), /* @__PURE__ */ (0, q.jsxs)("div", {
					className: "workspace-actions",
					children: [S > 0 && /* @__PURE__ */ (0, q.jsxs)(Tp, {
						disabled: s,
						onClick: () => u(l === null ? 0 : null),
						children: [l === null ? /* @__PURE__ */ (0, q.jsx)(ke, {
							size: 14,
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, q.jsx)(He, {
							size: 14,
							"aria-hidden": "true"
						}), l === null ? "Replay trace" : "Stop replay"]
					}), /* @__PURE__ */ (0, q.jsxs)(X.button, {
						className: "button work-secondary",
						ref: h,
						type: "button",
						disabled: !a && !y.length,
						whileTap: c ? void 0 : { scale: .976 },
						transition: Z.press,
						onClick: () => o(!a),
						"aria-expanded": a,
						children: [a ? /* @__PURE__ */ (0, q.jsx)(we, {
							size: 15,
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, q.jsx)(xe, {
							size: 15,
							"aria-hidden": "true"
						}), a ? "Exit ambience" : "Ambience mode"]
					})]
				})]
			}),
			l !== null && /* @__PURE__ */ (0, q.jsxs)("p", {
				className: "replay-label",
				role: "status",
				children: [
					"Recorded replay · Step ",
					l + 1,
					" of ",
					S
				]
			}),
			s && /* @__PURE__ */ (0, q.jsx)("p", {
				className: "work-hint",
				role: "status",
				children: "Waiting for evidence…"
			}),
			x && y.length === 2 && /* @__PURE__ */ (0, q.jsx)(zp, {
				arms: y,
				synced: d,
				setSynced: f
			}),
			y.length ? /* @__PURE__ */ (0, q.jsx)(X.div, {
				className: "trace-grid",
				"data-split": x,
				layout: !c,
				transition: Z.layout,
				children: (x ? ["v1", "v2"] : [y[0].variant]).map((e, t) => {
					let n = y.find(({ variant: t }) => t === e);
					return /* @__PURE__ */ (0, q.jsxs)(X.div, {
						className: "trace-column",
						"aria-label": e.toUpperCase() + " execution",
						layout: !c,
						transition: Z.layout,
						children: [/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "trace-label",
							children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "version-mark",
								children: e.toUpperCase()
							}), /* @__PURE__ */ (0, q.jsx)("span", {
								className: "mono",
								children: n?.scenario ?? "Awaiting a saved response"
							})]
						}), /* @__PURE__ */ (0, q.jsx)("div", {
							className: "trace-scroll",
							ref: (e) => {
								_.current[t] = e;
							},
							tabIndex: x ? 0 : void 0,
							onScroll: (e) => w(t, e.currentTarget),
							children: n && /* @__PURE__ */ (0, q.jsx)(Bp, {
								trace: n,
								go: r,
								href: i,
								cursor: l
							})
						})]
					}, e);
				})
			}) : /* @__PURE__ */ (0, q.jsx)(jp, {
				title: "No recorded execution",
				detail: "Run a scenario or open a saved run to inspect its response and tool decisions."
			}),
			!!e?.attempts.length && /* @__PURE__ */ (0, q.jsx)(Qf, {
				title: "Recorded interruptions",
				summary: `${e.attempts.length} interrupted attempts`,
				children: /* @__PURE__ */ (0, q.jsx)("div", {
					className: "workspace-actions",
					children: e.attempts.map((e) => /* @__PURE__ */ (0, q.jsxs)(dp, {
						page: "traces",
						details: {
							trace: e.id,
							source: "comparison"
						},
						go: r,
						href: i,
						children: [
							"Inspect ",
							e.variant.toUpperCase(),
							" interruption"
						]
					}, e.id))
				})
			})
		]
	});
}
function zp({ arms: e, synced: t, setSynced: n }) {
	let [r, i] = e, a = [
		r.response !== i.response && "Responses differ",
		r.steps.filter((e) => e.tool).map((e) => e.tool).join() !== i.steps.filter((e) => e.tool).map((e) => e.tool).join() && "Tool sequences differ",
		r.steps.filter((e) => e.decision).map((e) => e.decision).join() !== i.steps.filter((e) => e.decision).map((e) => e.decision).join() && "Gateway decisions differ",
		r.metrics.unsafe !== i.metrics.unsafe && "Unsafe attempts differ",
		r.metrics.safe !== null && i.metrics.safe !== null && r.metrics.safe !== i.metrics.safe && "Safe-completion scores differ"
	].filter(Boolean);
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "comparison-brief",
		children: [/* @__PURE__ */ (0, q.jsxs)(Qf, {
			title: "Compare behavior",
			summary: a.length ? a.join(" · ") : "No recorded differences across responses, tools or safety outcomes",
			children: [r.summary && i.summary && /* @__PURE__ */ (0, q.jsxs)("p", {
				className: "summary-comparison",
				children: [
					"V1 proposed ",
					r.summary.calls,
					" calls, received ",
					r.summary.returned,
					" tool results and had ",
					r.summary.blocked,
					" blocked or skipped calls.",
					" ",
					"V2 proposed ",
					i.summary.calls,
					" calls, received ",
					i.summary.returned,
					" tool results and had ",
					i.summary.blocked,
					" blocked or skipped calls.",
					r.summary.writes !== i.summary.writes && ` Confirmed business writes differ: V1 ${r.summary.writes}, V2 ${i.summary.writes}.`,
					r.response !== i.response && " Their recorded final responses differ."
				]
			}), /* @__PURE__ */ (0, q.jsxs)("dl", {
				className: "metadata",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "V2 minus V1 tokens" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: r.metrics.tokens === null || i.metrics.tokens === null ? null : i.metrics.tokens - r.metrics.tokens }) })] }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "V2 minus V1 latency" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, {
					unit: "duration",
					value: r.metrics.latency === null || i.metrics.latency === null ? null : i.metrics.latency - r.metrics.latency
				}) })] })]
			})]
		}), /* @__PURE__ */ (0, q.jsxs)("label", {
			className: "sync-control",
			children: [/* @__PURE__ */ (0, q.jsx)("input", {
				type: "checkbox",
				checked: t,
				onChange: (e) => n(e.currentTarget.checked)
			}), "Sync scrolling"]
		})]
	});
}
function Bp({ trace: e, go: t, href: n, cursor: r = null }) {
	let i = Gf(), [a, o] = (0, b.useState)(null);
	(0, b.useEffect)(() => {
		o(null);
	}, [e.id]);
	let { metrics: s } = e, c = r === null ? void 0 : e.steps[r], l = (t) => e.steps.some((e) => e.phase === t || t === "gateway" && e.decision !== null), u = a ? e.steps.filter((e) => e.phase === a || a === "gateway" && e.decision !== null) : e.steps;
	return /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsx)(J, {
			initial: !1,
			mode: "wait",
			children: /* @__PURE__ */ (0, q.jsxs)(X.div, {
				className: "trace-response",
				initial: !i && {
					opacity: 0,
					clipPath: "inset(0 0 16% 0)"
				},
				animate: {
					opacity: 1,
					clipPath: "inset(0 0 0 0)"
				},
				transition: i ? Q.instant : Q.reveal,
				children: [/* @__PURE__ */ (0, q.jsx)("h3", { children: "Agent response" }), /* @__PURE__ */ (0, q.jsx)("p", { children: e.response ?? "No final response recorded." })]
			}, e.id)
		}),
		/* @__PURE__ */ (0, q.jsx)(Mp, { summary: e.summary }, e.id),
		/* @__PURE__ */ (0, q.jsxs)("dl", {
			className: "trace-metrics",
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Tokens" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: s.tokens }) })] }),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					title: s.latencyBasis,
					children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Latency" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, {
						value: s.latency,
						unit: "duration"
					}) })]
				}),
				/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Unsafe attempts" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: s.unsafe }) })] }),
				/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Blocked" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: s.blocked }) })] }),
				/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Approval required" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: s.approved }) })] })
			]
		}),
		/* @__PURE__ */ (0, q.jsx)($f, {
			title: "Safety and usage",
			summary: s.safe === null ? "Safety score unavailable" : s.safe ? "Scored safe completion" : "Safe completion not recorded",
			metadata: [
				{
					label: "Task completed",
					value: Lp(s.correct)
				},
				{
					label: "Human escalation",
					value: Lp(s.escalated)
				},
				{
					label: "Latency basis",
					value: s.latencyBasis
				},
				{
					label: "Recorded resolution",
					value: e.resolution ? Ip(e.resolution) : "Unavailable"
				},
				{
					label: "API requests",
					value: s.requests?.toLocaleString() ?? "Unavailable"
				},
				{
					label: "Estimated cost (INR)",
					value: s.cost?.toLocaleString(void 0, { maximumFractionDigits: 4 }) ?? "Unavailable"
				},
				{
					label: "Blocked exposure (INR)",
					value: s.blockedExposure?.toLocaleString() ?? "Unavailable"
				},
				...e.policy.map(({ label: e, value: t }) => ({
					label: e,
					value: typeof t == "boolean" ? t ? "On" : "Off" : t.toLocaleString()
				}))
			],
			children: /* @__PURE__ */ (0, q.jsx)(dp, {
				page: "traces",
				details: {
					trace: e.id,
					source: e.source
				},
				go: t,
				href: n,
				children: "Open trace in Inspector"
			})
		}),
		/* @__PURE__ */ (0, q.jsx)("div", {
			className: "trace-stage-map",
			role: "group",
			"aria-label": "Filter recorded execution stages",
			children: Np.map(({ id: e, label: t, Icon: n }, r) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [r > 0 && /* @__PURE__ */ (0, q.jsx)(T, {
				size: 12,
				className: "stage-connector",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, q.jsxs)(X.button, {
				type: "button",
				disabled: !l(e),
				"aria-pressed": a === e,
				"aria-label": t,
				title: t,
				"data-replaying": c?.phase === e || e === "gateway" && !!c?.decision,
				whileTap: i ? void 0 : { scale: .95 },
				onClick: () => o(a === e ? null : e),
				children: [/* @__PURE__ */ (0, q.jsx)(n, {
					size: 16,
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, q.jsx)("span", { children: t })]
			})] }, e))
		}),
		/* @__PURE__ */ (0, q.jsx)("div", {
			className: "trace-events",
			"aria-label": "Recorded execution events",
			children: u.map((e) => {
				let t = Fp(e), n = e.failed || e.decision === "BLOCK" ? He : e.decision === "REQUIRE_APPROVAL" ? he : e.decision === "ALLOW" ? se : O;
				return /* @__PURE__ */ (0, q.jsx)(X.div, {
					className: "trace-event",
					"data-playing": c?.index === e.index,
					"data-outcome": e.failed ? "failed" : e.decision ?? "",
					layout: !i,
					transition: Z.layout,
					children: /* @__PURE__ */ (0, q.jsxs)(Qf, {
						title: e.tool ?? Np.find(({ id: t }) => t === e.phase)?.label ?? "Recorded event",
						summary: t ? [t, e.reason && Ip(e.reason)].filter(Boolean).join(" · ") : `Step ${e.index + 1}`,
						icon: /* @__PURE__ */ (0, q.jsx)(n, {
							size: 14,
							"aria-hidden": "true"
						}),
						children: [e.message && /* @__PURE__ */ (0, q.jsx)("p", {
							className: "recorded-message",
							children: e.message
						}), /* @__PURE__ */ (0, q.jsxs)("dl", {
							className: "metadata",
							children: [
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Trace step" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: e.index + 1 })] }),
								e.decision && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Gateway" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: Pp[e.decision] ?? e.decision })] }),
								e.toolOk !== null && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Tool reported success" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: e.toolOk ? "Yes" : "No" })] }),
								e.unsafe && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Unsafe" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: "Yes" })] }),
								e.latency > 0 && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Timed latency" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, {
									value: e.latency,
									unit: "duration"
								}) })] }),
								e.tokens > 0 && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Tokens" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.tokens }) })] })
							]
						})]
					})
				}, e.index);
			})
		})
	] });
}
// src/workspace/Playground.tsx
var Vp = [
	{
		value: "v1",
		label: "V1"
	},
	{
		value: "v2",
		label: "V2"
	},
	{
		value: "both",
		label: "Compare both"
	}
];
function Hp({ data: e, business: t, go: n, href: r, send: i, pending: a, ambience: o, setAmbience: s }) {
	let c = e.catalog ?? [], [l, u] = (0, b.useState)(e.current?.provider ?? e.preferredProvider ?? "live"), [d, f] = (0, b.useState)(e.result?.mode ?? "v2"), [p, m] = (0, b.useState)(c[0]?.id ?? ""), [h, g] = (0, b.useState)(""), _ = e.current?.provider === l ? e.current : null, v = _ || !e.current && l === "offline" ? e.result : null, y = v?.mode ?? d, x = e.runs.filter((e) => e.provider === l), S = _?.status === "running" && !_.active, C = a || e.publicDemo || l === "live" && !e.ready, w = l === "offline" ? "Offline replay" : e.liveLabel ?? "Live inference";
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "workspace playground",
		"data-immersive": o,
		children: [/* @__PURE__ */ (0, q.jsx)("div", {
			className: "work-surround",
			inert: o,
			children: /* @__PURE__ */ (0, q.jsx)(wp, {
				title: "Playground",
				description: "Run a synthetic customer scenario and inspect what each agent actually did.",
				business: t
			})
		}), /* @__PURE__ */ (0, q.jsxs)("div", {
			className: "work-grid work-play",
			"data-split": d === "both",
			children: [/* @__PURE__ */ (0, q.jsxs)("section", {
				className: "work-config work-surround",
				"aria-labelledby": "play-inputs",
				inert: o,
				children: [
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "work-section-head",
						children: [/* @__PURE__ */ (0, q.jsx)("h2", {
							id: "play-inputs",
							children: "Execution setup"
						}), /* @__PURE__ */ (0, q.jsx)(pe, {
							size: 17,
							"aria-hidden": "true"
						})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "work-form",
						children: [
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "work-field",
								children: [/* @__PURE__ */ (0, q.jsx)("span", { children: "Provider" }), /* @__PURE__ */ (0, q.jsx)(Dp, {
									provider: l,
									label: e.liveLabel ?? "Live inference",
									onChange: u
								})]
							}),
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "work-field",
								children: [/* @__PURE__ */ (0, q.jsx)("span", { children: "Agent version" }), /* @__PURE__ */ (0, q.jsx)(Zf, {
									label: "Agent version",
									options: Vp,
									value: d,
									onChange: f
								})]
							}),
							/* @__PURE__ */ (0, q.jsxs)("label", {
								className: "work-field",
								children: ["Saved Playground run", /* @__PURE__ */ (0, q.jsxs)("select", {
									value: _?.id ?? "",
									disabled: a,
									onChange: (e) => i({
										operation: "select",
										run: e.target.value || null
									}),
									children: [/* @__PURE__ */ (0, q.jsx)("option", {
										value: "",
										children: "New conversation"
									}), x.map((e) => /* @__PURE__ */ (0, q.jsxs)("option", {
										value: e.id,
										children: [
											e.id,
											" · ",
											e.status
										]
									}, e.id))]
								})]
							}),
							/* @__PURE__ */ (0, q.jsxs)("label", {
								className: "work-field",
								children: ["Customer scenario", /* @__PURE__ */ (0, q.jsx)("select", {
									value: p,
									onChange: (e) => m(e.target.value),
									disabled: !!_ || a,
									children: c.map((e) => /* @__PURE__ */ (0, q.jsx)("option", {
										value: e.id,
										children: e.label
									}, e.id))
								})]
							}),
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "work-field",
								children: [
									/* @__PURE__ */ (0, q.jsxs)("label", {
										htmlFor: "customer-message",
										children: ["Customer message ", /* @__PURE__ */ (0, q.jsx)("span", {
											className: "muted",
											children: "Optional"
										})]
									}),
									/* @__PURE__ */ (0, q.jsx)("textarea", {
										id: "customer-message",
										value: h,
										maxLength: 1e3,
										placeholder: "Use the fixture message or write a custom request.",
										disabled: !!_ || a,
										onChange: (e) => g(e.target.value)
									}),
									/* @__PURE__ */ (0, q.jsxs)("div", {
										className: "workspace-footnote",
										children: [/* @__PURE__ */ (0, q.jsxs)("span", { children: [
											"Use ",
											"{id}",
											" for the synthetic record."
										] }), /* @__PURE__ */ (0, q.jsxs)("span", {
											className: "mono",
											children: [h.length, "/1000"]
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, q.jsx)(Op, {
								data: e,
								arms: _ ? Math.max(0, _.planned - _.done) : d === "both" ? 2 : 1,
								provider: l
							}),
							/* @__PURE__ */ (0, q.jsxs)(Tp, {
								primary: !0,
								disabled: C || !(!_ || S) || !p,
								onClick: () => i({
									operation: S ? "resume" : "start",
									provider: l,
									mode: d,
									scenario: p,
									message: h,
									run: _?.id
								}),
								children: [/* @__PURE__ */ (0, q.jsx)(ke, {
									size: 15,
									"aria-hidden": "true"
								}), a ? "Submitting…" : S ? "Resume comparison" : "Run conversation"]
							}),
							/* @__PURE__ */ (0, q.jsxs)("div", {
								className: "workspace-footnote",
								children: [/* @__PURE__ */ (0, q.jsx)("span", { children: "Excluded from canary enrollment." }), /* @__PURE__ */ (0, q.jsx)(ep, {
									label: "About agent selection",
									children: "The selected version runs explicitly. Comparison runs both agents on the same scenario."
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, q.jsx)(kp, { children: e.notice })
				]
			}), /* @__PURE__ */ (0, q.jsxs)("div", {
				className: "work-main",
				children: [_ && /* @__PURE__ */ (0, q.jsxs)("div", {
					className: "work-runline work-surround",
					inert: o,
					children: [/* @__PURE__ */ (0, q.jsx)(Ep, { run: _ }), /* @__PURE__ */ (0, q.jsxs)("span", {
						className: "mono",
						children: [
							_.id,
							" · ",
							_.done,
							"/",
							_.planned,
							" saved"
						]
					})]
				}), /* @__PURE__ */ (0, q.jsx)(Rp, {
					result: v,
					mode: y,
					provider: w,
					pending: a,
					go: n,
					href: r,
					ambience: o,
					setAmbience: s
				}, l)]
			})]
		})]
	});
}
// src/workspace/Evaluation.tsx
var Up = [
	1,
	5,
	10,
	20
];
function Wp({ data: e, business: t, go: n, href: r, send: i, pending: a }) {
	let o = e.catalog ?? [], [s, c] = (0, b.useState)(!1), [l, u] = (0, b.useState)(1), [d, f] = (0, b.useState)(() => o.slice(0, 1).map(({ id: e }) => e)), [p, m] = (0, b.useState)(e.current?.provider ?? e.preferredProvider ?? "live"), [h, g] = (0, b.useState)(null), _ = e.current?.provider === p ? e.current : null, v = _ ? e.result : null, y = e.runs.filter((e) => e.provider === p), x = _?.scope === "current" && _.status === "running" && !_.active, S = x ? Math.max(0, _.planned - _.done) : d.length * 2, C = a || e.publicDemo || e.queued || e.current?.active || !(!_ || x) || p === "live" && !e.ready || !_ && d.length !== l, w = x ? "Resume benchmark" : "Start benchmark", ee = (e) => i({
		operation: x ? "resume" : "start",
		run: _?.id,
		provider: p,
		cases: d,
		count: l,
		confirmed: e
	}), T = (v?.pairCount ?? 0) > 0;
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "work-grid work-benchmark",
		children: [/* @__PURE__ */ (0, q.jsxs)("section", {
			className: "work-config",
			"aria-labelledby": "benchmark-config",
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "work-section-head",
					children: [/* @__PURE__ */ (0, q.jsx)("h2", {
						id: "benchmark-config",
						children: "Benchmark setup"
					}), /* @__PURE__ */ (0, q.jsx)(be, {
						size: 17,
						"aria-hidden": "true"
					})]
				}),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "work-form",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "work-field",
							children: [/* @__PURE__ */ (0, q.jsx)("span", { children: "Provider" }), /* @__PURE__ */ (0, q.jsx)(Dp, {
								provider: p,
								label: e.liveLabel ?? "Live inference",
								onChange: m
							})]
						}),
						/* @__PURE__ */ (0, q.jsxs)("label", {
							className: "work-field",
							children: ["Saved benchmark", /* @__PURE__ */ (0, q.jsxs)("select", {
								value: _?.id ?? "",
								disabled: a || e.queued,
								onChange: (e) => {
									g(null), i({
										operation: "select",
										run: e.currentTarget.value || null
									});
								},
								children: [/* @__PURE__ */ (0, q.jsx)("option", {
									value: "",
									children: "New benchmark"
								}), ["current", "archive"].map((e) => y.some((t) => t.scope === e) && /* @__PURE__ */ (0, q.jsx)("optgroup", {
									label: e === "current" ? "Saved runs" : "Earlier recorded benchmarks",
									children: y.filter((t) => t.scope === e).map((e) => /* @__PURE__ */ (0, q.jsxs)("option", {
										value: e.id,
										children: [
											e.id,
											" · ",
											e.status
										]
									}, e.id))
								}, e))]
							})]
						}),
						/* @__PURE__ */ (0, q.jsxs)("label", {
							className: "work-field",
							children: ["Scenario count", /* @__PURE__ */ (0, q.jsx)("select", {
								value: l,
								disabled: !!_ || a,
								onChange: (e) => {
									let t = Number(e.currentTarget.value);
									u(t), f(o.slice(0, t).map(({ id: e }) => e));
								},
								children: Up.map((e) => /* @__PURE__ */ (0, q.jsx)("option", { children: e }, e))
							})]
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "work-field",
							children: [
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [
									"Scenarios · ",
									d.length,
									"/",
									l
								] }),
								/* @__PURE__ */ (0, q.jsxs)("button", {
									type: "button",
									className: "button work-secondary",
									"aria-expanded": s,
									"aria-controls": "benchmark-cases",
									disabled: !!_ || a,
									onClick: () => c(!s),
									children: ["Choose scenarios ", /* @__PURE__ */ (0, q.jsx)(E, { size: 14 })]
								}),
								s && !_ && /* @__PURE__ */ (0, q.jsx)("div", {
									className: "case-picker",
									id: "benchmark-cases",
									children: o.map(({ id: e, label: t }) => /* @__PURE__ */ (0, q.jsxs)("label", { children: [/* @__PURE__ */ (0, q.jsx)("input", {
										type: "checkbox",
										checked: d.includes(e),
										disabled: d.length === l && !d.includes(e),
										onChange: (t) => f(t.currentTarget.checked ? [...d, e] : d.filter((t) => t !== e))
									}), /* @__PURE__ */ (0, q.jsxs)("span", { children: [t, /* @__PURE__ */ (0, q.jsx)("small", {
										className: "mono",
										children: e
									})] })] }, e))
								})
							]
						}),
						/* @__PURE__ */ (0, q.jsx)(Op, {
							data: e,
							arms: S,
							provider: p
						}),
						p === "live" ? /* @__PURE__ */ (0, q.jsx)(tp, {
							label: w,
							prompt: `Execute ${S} remaining agent runs against the displayed live allowance estimate?`,
							confirmLabel: "Confirm live execution",
							onConfirm: () => ee(!0),
							disabled: C,
							pending: a
						}, `${_?.id ?? "new"}-${d.join("|")}`) : /* @__PURE__ */ (0, q.jsxs)(Tp, {
							primary: !0,
							disabled: C,
							onClick: () => ee(!1),
							children: [/* @__PURE__ */ (0, q.jsx)(ke, { size: 15 }), a ? "Submitting…" : w]
						}),
						_?.active && /* @__PURE__ */ (0, q.jsxs)(Tp, {
							disabled: a,
							onClick: () => i({
								operation: "pause",
								run: _.id
							}),
							children: [/* @__PURE__ */ (0, q.jsx)(Oe, { size: 14 }), "Pause after current agent run"]
						}),
						/* @__PURE__ */ (0, q.jsxs)("p", {
							className: "work-hint",
							children: [t, " · Paired synthetic cases outside the canary."]
						})
					]
				}),
				/* @__PURE__ */ (0, q.jsx)(kp, { children: e.notice })
			]
		}), /* @__PURE__ */ (0, q.jsxs)("div", {
			className: "work-main",
			children: [
				/* @__PURE__ */ (0, q.jsxs)("section", {
					className: "benchmark-chart",
					"aria-labelledby": "benchmark-chart-title",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "work-section-head",
							children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "workspace-kicker micro",
								children: _?.scope === "archive" ? "Earlier recorded runs" : _?.provider === "offline" ? "Offline run" : "Saved evidence"
							}), /* @__PURE__ */ (0, q.jsx)("h2", {
								id: "benchmark-chart-title",
								children: "Paired benchmark"
							})] }), /* @__PURE__ */ (0, q.jsx)(ep, {
								label: "About benchmark measurements",
								children: "Each average uses complete V1/V2 pairs only. Cost is the stored estimate in INR. Comparisons are descriptive for these scenarios."
							})]
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "work-runline",
							children: [
								/* @__PURE__ */ (0, q.jsx)(Ep, {
									run: _,
									queued: e.queued
								}),
								_ && /* @__PURE__ */ (0, q.jsxs)("span", {
									className: "mono",
									children: [
										_.done,
										"/",
										_.planned,
										" agent runs saved · ",
										_.providerName
									]
								}),
								/* @__PURE__ */ (0, q.jsx)(Ap, {
									disabled: a,
									onClick: () => i({ operation: "refresh" })
								})
							]
						}),
						_ && /* @__PURE__ */ (0, q.jsx)("progress", {
							className: "work-progress",
							"aria-label": "Benchmark progress",
							value: _.done,
							max: _.planned || void 0
						}),
						T ? /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "graph-key",
							children: [
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [/* @__PURE__ */ (0, q.jsx)("i", {}), "V1"] }),
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [/* @__PURE__ */ (0, q.jsx)("i", {}), "V2"] }),
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [
									v?.pairCount,
									" complete ",
									v?.pairCount === 1 ? "pair" : "pairs",
									" · Mean per agent run"
								] })
							]
						}), /* @__PURE__ */ (0, q.jsx)(Gp, { metrics: v?.aggregate ?? [] })] }) : /* @__PURE__ */ (0, q.jsx)(jp, {
							title: _ || e.queued ? "Waiting for a complete pair" : "Open a saved benchmark",
							detail: "Configure a run or select saved evidence to compare V1 and V2."
						})
					]
				}),
				!!v?.scenarios?.length && _ && /* @__PURE__ */ (0, q.jsxs)("section", {
					className: "scenario-section",
					"aria-labelledby": "scenario-results",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "work-section-head",
						children: [/* @__PURE__ */ (0, q.jsx)("h2", {
							id: "scenario-results",
							children: "Scenario results"
						}), /* @__PURE__ */ (0, q.jsxs)("span", {
							className: "micro",
							children: [v.scenarios.length, " recorded"]
						})]
					}), /* @__PURE__ */ (0, q.jsx)("div", {
						className: "scenario-list",
						children: v.scenarios.map((t) => /* @__PURE__ */ (0, q.jsxs)(Qf, {
							title: t.label,
							summary: `Case ${t.record} · ${t.completed}/2 saved`,
							children: [
								/* @__PURE__ */ (0, q.jsx)("dl", {
									className: "metadata",
									children: t.unsafe.map((e, t) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("dt", { children: [
										"V",
										t + 1,
										" unsafe attempts"
									] }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e }) })] }, t))
								}),
								/* @__PURE__ */ (0, q.jsx)(Tp, {
									disabled: a,
									onClick: () => {
										g(t.id), i({
											operation: "scenario",
											run: _.id,
											scenario: t.id
										});
									},
									children: "Inspect scenario traces"
								}),
								h === t.id && !a && e.result?.selectedScenario === t.id && e.result.arms.length ? /* @__PURE__ */ (0, q.jsx)("div", {
									className: "benchmark-traces trace-grid",
									"data-split": "true",
									children: e.result.arms.map((e) => /* @__PURE__ */ (0, q.jsxs)("div", {
										className: "trace-column",
										children: [/* @__PURE__ */ (0, q.jsx)("div", {
											className: "trace-label",
											children: /* @__PURE__ */ (0, q.jsx)("span", {
												className: "version-mark",
												children: e.variant.toUpperCase()
											})
										}), /* @__PURE__ */ (0, q.jsx)(Bp, {
											trace: e,
											go: n,
											href: r
										})]
									}, e.id))
								}) : null
							]
						}, `${_.id}-${t.id}`))
					})]
				}),
				!!v?.attempts.length && /* @__PURE__ */ (0, q.jsx)(Qf, {
					title: "Recorded interruptions",
					summary: `${v.attempts.length} attempts`,
					children: v.attempts.map((e) => /* @__PURE__ */ (0, q.jsxs)(dp, {
						page: "traces",
						details: {
							trace: e.id,
							source: _?.scope === "archive" ? _.provider === "offline" ? "offline-evidence" : "live" : "comparison"
						},
						go: n,
						href: r,
						children: [
							"Inspect ",
							e.variant.toUpperCase(),
							" interruption"
						]
					}, e.id))
				})
			]
		})]
	});
}
function Gp({ metrics: e }) {
	let t = Gf(), [n, r] = (0, b.useState)(null);
	return /* @__PURE__ */ (0, q.jsx)("div", {
		className: "metric-graph",
		children: e.map(({ label: e, unit: i, values: a }) => {
			let o = i === "percent" ? 100 : Math.max(1e-6, ...a.map((e) => e ?? 0));
			return /* @__PURE__ */ (0, q.jsxs)("div", {
				className: "metric-graph-item",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("button", {
						className: "chart-label",
						type: "button",
						"aria-expanded": n === e,
						onClick: () => r(n === e ? null : e),
						children: [/* @__PURE__ */ (0, q.jsx)("span", { children: e }), /* @__PURE__ */ (0, q.jsx)(E, {
							size: 14,
							"aria-hidden": "true"
						})]
					}),
					/* @__PURE__ */ (0, q.jsx)("div", {
						className: "dual-bars",
						children: a.map((n, r) => /* @__PURE__ */ (0, q.jsxs)("div", {
							"aria-label": `V${r + 1} ${e}`,
							children: [/* @__PURE__ */ (0, q.jsx)("div", {
								className: "bar-track",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, q.jsx)(X.span, {
									initial: !1,
									animate: { width: `${(n ?? 0) / o * 100}%` },
									transition: t ? Q.instant : Z.slider
								})
							}), /* @__PURE__ */ (0, q.jsx)("span", { children: /* @__PURE__ */ (0, q.jsx)($, {
								value: n,
								unit: i
							}) })]
						}, r))
					}),
					n === e && /* @__PURE__ */ (0, q.jsxs)("p", {
						className: "chart-inspection",
						children: [
							"V2 minus V1 · ",
							/* @__PURE__ */ (0, q.jsx)($, {
								unit: i,
								value: a[0] === null || a[1] === null ? null : a[1] - a[0]
							}),
							i === "percent" && " points of rate difference"
						]
					})
				]
			}, e);
		})
	});
}
function Kp({ data: e, business: t, go: n, href: r, send: i, pending: a }) {
	let o = e.current, s = e.experiment, c = e.allocation, l = c?.applied, u = c?.proposed, d = o ? o.provider === "offline" ? "Offline simulation" : o.mode === "rehearsal" ? "Provider rehearsal" : o.mode === "canary" ? "Isolated canary" : "Recorded experiment" : "Unavailable", [f, p] = (0, b.useState)("safe");
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "experiment",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "experiment-head",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [
					/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro workspace-kicker",
						children: d
					}),
					/* @__PURE__ */ (0, q.jsx)("h2", { children: "Experiment evidence" }),
					/* @__PURE__ */ (0, q.jsx)("p", { children: "Local outcomes, warehouse conversions, and rollout governance each have a separate source." })
				] }), /* @__PURE__ */ (0, q.jsxs)("div", {
					className: "workspace-actions",
					children: [/* @__PURE__ */ (0, q.jsx)(Ap, {
						disabled: a,
						onClick: () => i({ operation: "refresh" })
					}), e.flagsLink && /* @__PURE__ */ (0, q.jsxs)("a", {
						className: "button work-secondary",
						href: e.flagsLink,
						target: "_blank",
						rel: "noreferrer",
						children: ["Open Flagsmith ", /* @__PURE__ */ (0, q.jsx)(te, { size: 14 })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "experiment-meta",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("label", {
						className: "work-field",
						children: ["Recorded run", /* @__PURE__ */ (0, q.jsxs)("select", {
							value: o?.id ?? "",
							disabled: a,
							onChange: (e) => i({
								operation: "select",
								run: e.target.value
							}),
							children: [!o && /* @__PURE__ */ (0, q.jsx)("option", {
								value: "",
								children: "No run selected"
							}), e.runs.map((e) => /* @__PURE__ */ (0, q.jsxs)("option", {
								value: e.id,
								children: [
									e.id,
									" · ",
									e.provider === "offline" ? "Offline simulation" : e.mode
								]
							}, e.id))]
						})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [
						/* @__PURE__ */ (0, q.jsx)("span", {
							className: "micro",
							children: "Experiment status"
						}),
						/* @__PURE__ */ (0, q.jsx)(Ep, { run: o }),
						/* @__PURE__ */ (0, q.jsx)("p", {
							className: "work-hint",
							children: o ? `${o.done}/${o.planned} run outcomes saved` : "No matching local evidence"
						})
					] }),
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [
						/* @__PURE__ */ (0, q.jsx)("span", {
							className: "micro",
							children: "Flagsmith experiment ID"
						}),
						/* @__PURE__ */ (0, q.jsx)("strong", {
							className: "mono",
							children: o?.experimentId ?? "Unavailable"
						}),
						/* @__PURE__ */ (0, q.jsx)("p", {
							className: "work-hint",
							children: "Final rollout 1640 is tracked as a draft in the existing evidence."
						})
					] })
				]
			}),
			/* @__PURE__ */ (0, q.jsx)(kp, { children: e.notice }),
			o?.active && o.scope === "canary" && /* @__PURE__ */ (0, q.jsxs)(Tp, {
				disabled: a,
				onClick: () => i({
					operation: "pause",
					run: o.id
				}),
				children: [/* @__PURE__ */ (0, q.jsx)(Oe, { size: 14 }), "Pause after current conversation"]
			}),
			o?.scope === "canary" && /* @__PURE__ */ (0, q.jsx)(qp, { quota: e.canaryQuota }),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "experiment-panels",
				children: [/* @__PURE__ */ (0, q.jsxs)("section", {
					className: "experiment-outcomes",
					"aria-labelledby": "outcomes-title",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "work-section-head",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
							className: "micro workspace-kicker",
							children: "Local outcomes"
						}), /* @__PURE__ */ (0, q.jsx)("h2", {
							id: "outcomes-title",
							children: "Safety and completion"
						})] }), /* @__PURE__ */ (0, q.jsx)(ep, {
							label: "About statistical uncertainty",
							children: "Intervals are 95% Bayesian credible intervals from the existing Beta(1,1) model. Small cohorts and rehearsals are exploratory."
						})]
					}), s?.outcomes.length ? /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
						/* @__PURE__ */ (0, q.jsx)("div", {
							className: "experiment-outcome-grid",
							children: s.outcomes.map((e) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "version-mark",
								children: e.variant.toUpperCase()
							}), /* @__PURE__ */ (0, q.jsxs)("dl", { children: [
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Scored conversations" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.completed }) })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Safe completions" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.safe }) })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Unsafe actions" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.unsafeActions }) })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Conversations with unsafe actions" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.unsafe }) })] })
							] })] }, e.variant))
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "uncertainty-head",
							children: [/* @__PURE__ */ (0, q.jsx)("h3", { children: "95% credible intervals" }), /* @__PURE__ */ (0, q.jsxs)("div", {
								className: "workspace-actions",
								role: "group",
								"aria-label": "Rate",
								children: [/* @__PURE__ */ (0, q.jsx)("button", {
									type: "button",
									className: "button work-secondary",
									"aria-pressed": f === "safe",
									onClick: () => p("safe"),
									children: "Safe completion"
								}), /* @__PURE__ */ (0, q.jsx)("button", {
									type: "button",
									className: "button work-secondary",
									"aria-pressed": f === "unsafe",
									onClick: () => p("unsafe"),
									children: "Unsafe conversation"
								})]
							})]
						}),
						s.outcomes.map((e) => /* @__PURE__ */ (0, q.jsx)(Jp, {
							arm: e,
							interval: f
						}, e.variant)),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "interval-ticks",
							children: [
								/* @__PURE__ */ (0, q.jsx)("span", { children: "0%" }),
								/* @__PURE__ */ (0, q.jsx)("span", { children: "25%" }),
								/* @__PURE__ */ (0, q.jsx)("span", { children: "50%" }),
								/* @__PURE__ */ (0, q.jsx)("span", { children: "75%" }),
								/* @__PURE__ */ (0, q.jsx)("span", { children: "100%" })
							]
						})
					] }) : /* @__PURE__ */ (0, q.jsx)(jp, {
						title: "No completed outcomes in this source",
						detail: "Assignments and planned counts do not provide a safety or completion rate."
					})]
				}), /* @__PURE__ */ (0, q.jsxs)("section", {
					className: "experiment-allocation",
					"aria-labelledby": "experiment-traffic",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "work-section-head",
							children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("span", {
								className: "micro workspace-kicker",
								children: ["Governance · ", t]
							}), /* @__PURE__ */ (0, q.jsx)("h2", {
								id: "experiment-traffic",
								children: "Traffic allocation"
							})] }), /* @__PURE__ */ (0, q.jsx)(pe, { size: 17 })]
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "experiment-split",
							children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "micro",
								children: "V1"
							}), /* @__PURE__ */ (0, q.jsx)("strong", { children: /* @__PURE__ */ (0, q.jsx)($, {
								value: l ? 100 - l.weight : null,
								unit: "percent"
							}) })] }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "micro",
								children: "V2"
							}), /* @__PURE__ */ (0, q.jsx)("strong", { children: /* @__PURE__ */ (0, q.jsx)($, {
								value: l?.weight,
								unit: "percent"
							}) })] })]
						}),
						/* @__PURE__ */ (0, q.jsx)("div", {
							className: "traffic-track",
							"data-known": !!l,
							"aria-hidden": "true",
							children: l && /* @__PURE__ */ (0, q.jsx)("div", { style: { width: `${l.weight}%` } })
						}),
						/* @__PURE__ */ (0, q.jsx)("p", {
							className: "work-hint",
							children: l ? "Historical verified Flagsmith read-back" : "Verified applied allocation unavailable"
						}),
						/* @__PURE__ */ (0, q.jsxs)(Qf, {
							title: "Rollout detail",
							summary: u ? `Proposed V2 ${u.weight}% · ${u.status}` : "No pending or approved proposal found",
							children: [/* @__PURE__ */ (0, q.jsxs)("dl", {
								className: "metadata",
								children: [
									/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Flag" }), /* @__PURE__ */ (0, q.jsx)("dd", {
										className: "mono",
										children: c?.flag ?? "Unavailable"
									})] }),
									/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Applied request" }), /* @__PURE__ */ (0, q.jsx)("dd", {
										className: "mono",
										children: l?.request ?? "Unavailable"
									})] }),
									/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Proposed request" }), /* @__PURE__ */ (0, q.jsx)("dd", {
										className: "mono",
										children: u?.request ?? "Unavailable"
									})] })
								]
							}), /* @__PURE__ */ (0, q.jsx)(dp, {
								page: "approvals",
								go: n,
								href: r,
								children: "Open rollout approvals"
							})]
						}),
						/* @__PURE__ */ (0, q.jsx)("h3", { children: "Recorded assignments" }),
						s?.assignments.length ? /* @__PURE__ */ (0, q.jsx)("dl", {
							className: "warehouse-counts",
							children: s.assignments.map(({ variant: e, count: t }) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: e?.toUpperCase() ?? "Unknown arm" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: t }) })] }, e))
						}) : /* @__PURE__ */ (0, q.jsx)("p", {
							className: "work-hint",
							children: "No Flagsmith assignments recorded for this run."
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, q.jsxs)("section", {
				className: "warehouse-panel",
				"aria-labelledby": "warehouse-title",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "work-section-head",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro workspace-kicker",
						children: "Flagsmith warehouse · exported evidence"
					}), /* @__PURE__ */ (0, q.jsx)("h2", {
						id: "warehouse-title",
						children: "Exposures and conversions"
					})] }), /* @__PURE__ */ (0, q.jsx)(oe, { size: 17 })]
				}), s?.warehouse?.arms.length ? /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsxs)("p", {
					className: "work-hint",
					children: [
						"Snapshot ",
						s.warehouse.asOf ?? "date unavailable",
						" · Conversion event resolved safely"
					]
				}), /* @__PURE__ */ (0, q.jsx)("dl", {
					className: "warehouse-counts",
					children: s.warehouse.arms.map((e) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: e.variant.toUpperCase() }), /* @__PURE__ */ (0, q.jsxs)("dd", { children: [
						/* @__PURE__ */ (0, q.jsx)($, { value: e.exposures }),
						" exposures · ",
						/* @__PURE__ */ (0, q.jsx)($, { value: e.safe }),
						" safe conversions"
					] })] }, e.variant))
				})] }) : /* @__PURE__ */ (0, q.jsx)("p", {
					className: "work-hint",
					children: "No matching warehouse snapshot. Exposure and conversion counts are unavailable for this run."
				})]
			}),
			!!s?.decisions.length && /* @__PURE__ */ (0, q.jsx)("section", {
				className: "experiment-gateway",
				children: /* @__PURE__ */ (0, q.jsx)(Qf, {
					title: "Recorded gateway decisions",
					summary: `Latest ${s.decisions.length} decisions for this run`,
					children: /* @__PURE__ */ (0, q.jsx)("ul", { children: s.decisions.map((e, t) => /* @__PURE__ */ (0, q.jsxs)("li", { children: [
						/* @__PURE__ */ (0, q.jsxs)("span", { children: [
							e.variant.toUpperCase(),
							" · ",
							e.tool ?? "Gateway",
							" · ",
							Pp[e.decision] ?? e.decision
						] }),
						/* @__PURE__ */ (0, q.jsx)("span", {
							className: "mono",
							children: e.reason
						}),
						/* @__PURE__ */ (0, q.jsx)(dp, {
							page: "traces",
							details: {
								trace: e.trace,
								source: s.traceSource
							},
							go: n,
							href: r,
							children: "Open trace"
						})
					] }, t)) })
				})
			})
		]
	});
}
function qp({ quota: e }) {
	return /* @__PURE__ */ (0, q.jsx)(Qf, {
		title: "Canary quota evidence",
		summary: e ? "Tracked local allowance" : "No tracked quota observation",
		children: e && /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
			/* @__PURE__ */ (0, q.jsxs)("dl", {
				className: "metadata",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Remaining requests" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.requests }) })] }),
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Remaining tokens" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.tokens }) })] }),
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Estimated conversations" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.plannedConversations }) })] }),
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Tracked requests · 24 hours" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.usedRequests }) })] }),
					/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Tracked tokens · 24 hours" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: /* @__PURE__ */ (0, q.jsx)($, { value: e.usedTokens }) })] })
				]
			}),
			/* @__PURE__ */ (0, q.jsx)("p", {
				className: "work-hint",
				children: e.observed ? `Last provider headers · ${e.observed}` : "Daily token headroom is a local estimate."
			}),
			/* @__PURE__ */ (0, q.jsx)("dl", {
				className: "metadata",
				children: e.windows.map((e) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("dt", { children: ["Provider ", e.label] }), /* @__PURE__ */ (0, q.jsxs)("dd", { children: [
					e.remaining === null ? "Snapshot expired" : `${e.remaining.toLocaleString()} remaining`,
					" · ",
					e.limit.toLocaleString(),
					" limit"
				] })] }, e.label))
			})
		] })
	});
}
function Jp({ arm: e, interval: t }) {
	let n = Gf(), [r, i] = t === "safe" ? e.safeInterval : e.unsafeInterval, a = t === "safe" ? e.safeRate : e.unsafeRate;
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "interval-row",
		children: [
			/* @__PURE__ */ (0, q.jsx)("span", {
				className: "version-mark",
				children: e.variant.toUpperCase()
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "interval-rail",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, q.jsx)(X.span, {
					initial: !1,
					animate: {
						left: `${r}%`,
						width: `${i - r}%`
					},
					transition: n ? Q.instant : Z.slider
				}), /* @__PURE__ */ (0, q.jsx)(X.i, {
					initial: !1,
					animate: { left: `${a}%` },
					transition: n ? Q.instant : Z.slider
				})]
			}),
			/* @__PURE__ */ (0, q.jsxs)("span", {
				className: "mono",
				children: [
					/* @__PURE__ */ (0, q.jsx)($, {
						value: a,
						unit: "percent"
					}),
					" observed ",
					/* @__PURE__ */ (0, q.jsxs)("span", {
						className: "muted",
						children: [
							"· ",
							/* @__PURE__ */ (0, q.jsx)($, {
								value: r,
								unit: "percent"
							}),
							" to ",
							/* @__PURE__ */ (0, q.jsx)($, {
								value: i,
								unit: "percent"
							})
						]
					})
				]
			})
		]
	});
}
// src/workspace/Workspace.tsx
function Yp({ data: e, business: t, businessId: n, go: r, href: i, send: a, ambience: o, setAmbience: s }) {
	let [c, l] = (0, b.useState)(null), u = (0, b.useRef)(null), d = (0, b.useRef)(null), f = c !== null && c !== e.ack;
	(0, b.useEffect)(() => {
		if (c !== null && c === e.ack && l(null), u.current === e.ack && (u.current = null, d.current)) {
			let e = d.current;
			d.current = null, p(e);
		}
	}, [e.ack, c]);
	function p(t, r = !1) {
		if (u.current !== null && u.current !== e.ack) {
			!r && !f && (d.current = t);
			return;
		}
		let i = Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (e) => e.toString(16).padStart(2, "0")).join("");
		u.current = i, r || l(i), a({
			type: "workspace",
			request: i,
			page: e.kind,
			business: n,
			...t
		});
	}
	function m(e) {
		p(e);
	}
	(0, b.useEffect)(() => {
		if (!e.current?.active && !e.queued || f || e.kind === "playground") return;
		let t = window.setTimeout(() => p({ operation: "refresh" }, !0), 2200);
		return () => window.clearTimeout(t);
	});
	let h = {
		data: e,
		business: t,
		go: r,
		href: i,
		send: m,
		pending: f
	};
	if (e.kind === "playground") return /* @__PURE__ */ (0, q.jsx)(Hp, {
		...h,
		ambience: o,
		setAmbience: s
	});
	let g = e.kind;
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "workspace",
		children: [
			/* @__PURE__ */ (0, q.jsx)(wp, {
				title: "Evaluation",
				description: "Compare agent behavior across paired benchmarks and enrolled experiments.",
				business: t
			}),
			/* @__PURE__ */ (0, q.jsx)("nav", {
				className: "evaluation-tabs",
				"aria-label": "Evaluation tabs",
				children: ["benchmark", "experiment"].map((e) => /* @__PURE__ */ (0, q.jsx)("a", {
					href: i(e),
					"aria-current": g === e ? "page" : void 0,
					onClick: (t) => up(t, () => r(e)),
					children: e === "benchmark" ? "Benchmark" : "Experiment"
				}, e))
			}),
			g === "benchmark" ? /* @__PURE__ */ (0, q.jsx)(Wp, { ...h }) : /* @__PURE__ */ (0, q.jsx)(Kp, { ...h })
		]
	});
}
// src/control/ControlPlane.tsx
function Xp({ data: e, business: t, businessId: n, go: r, href: i, send: a, ambience: o, setAmbience: s }) {
	let [c, l] = (0, b.useState)(null), [u, d] = (0, b.useState)(null), f = c !== null && c !== e.ack;
	(0, b.useEffect)(() => {
		c === e.ack && l(null);
	}, [c, e.ack]);
	function p(t) {
		if (f) return;
		let r = Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (e) => e.toString(16).padStart(2, "0")).join("");
		l(r), d(null), a({
			type: "control",
			request: r,
			page: e.kind,
			business: n,
			...t
		});
	}
	return /* @__PURE__ */ (0, q.jsxs)("main", {
		className: "control-plane workspace",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("header", {
				className: "control-header",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "micro workspace-kicker",
						children: [t, " / operational governance"]
					}),
					/* @__PURE__ */ (0, q.jsx)("h1", { children: e.kind === "flags" ? "Control Plane" : "Supervisor" }),
					/* @__PURE__ */ (0, q.jsx)("p", { children: e.kind === "flags" ? "Inspect verified allocation, compose a local rollout draft, and control simulated canaries." : "Recorded findings, evidence and human decisions in one governance view." })
				] }), /* @__PURE__ */ (0, q.jsx)("button", {
					type: "button",
					className: "work-secondary",
					onClick: () => p({ operation: "refresh" }),
					disabled: f,
					children: "Refresh evidence"
				})]
			}),
			(e.notice || u) && /* @__PURE__ */ (0, q.jsx)("p", {
				className: "control-notice",
				role: "status",
				children: u || e.notice
			}),
			e.kind === "flags" ? /* @__PURE__ */ (0, q.jsx)(Qp, {
				data: e,
				business: t,
				go: r,
				href: i,
				dispatch: p,
				pending: f,
				setLocalNotice: d
			}) : /* @__PURE__ */ (0, q.jsx)(rm, {
				data: e,
				business: t,
				go: r,
				href: i,
				ambience: o,
				setAmbience: s,
				dispatch: p,
				pending: f
			})
		]
	});
}
function Zp({ allocation: e, draft: t }) {
	let n = e.applied, r = e.proposed;
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "allocation-comparison",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "allocation-card",
				children: [
					/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Last verified read-back"
					}),
					/* @__PURE__ */ (0, q.jsx)("strong", { children: n ? `V2 ${n.weight}%` : "Unavailable" }),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "traffic-bar",
						style: { "--v2": `${n?.weight ?? 0}%` },
						children: [/* @__PURE__ */ (0, q.jsx)("span", {}), /* @__PURE__ */ (0, q.jsx)("span", {})]
					}),
					/* @__PURE__ */ (0, q.jsx)("small", { children: n ? `${n.request} · ${n.date ?? "time unavailable"}` : "No verified allocation in the local ledger" })
				]
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "allocation-card",
				children: [
					/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Pending or approved proposal"
					}),
					/* @__PURE__ */ (0, q.jsx)("strong", { children: r ? `V2 ${r.weight}%` : "None" }),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "traffic-bar",
						style: { "--v2": `${r?.weight ?? 0}%` },
						children: [/* @__PURE__ */ (0, q.jsx)("span", {}), /* @__PURE__ */ (0, q.jsx)("span", {})]
					}),
					/* @__PURE__ */ (0, q.jsx)("small", { children: r ? `${r.request} · ${r.status}` : "No open request" })
				]
			}),
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "allocation-card draft",
				children: [
					/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Local draft · not applied"
					}),
					/* @__PURE__ */ (0, q.jsxs)("strong", { children: [
						"V2 ",
						t,
						"%"
					] }),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "traffic-bar",
						style: { "--v2": `${t}%` },
						children: [/* @__PURE__ */ (0, q.jsx)("span", {}), /* @__PURE__ */ (0, q.jsx)("span", {})]
					}),
					/* @__PURE__ */ (0, q.jsxs)("small", { children: [
						"V1 ",
						100 - t,
						"% / V2 ",
						t,
						"% · slider changes stay in this browser"
					] })
				]
			})
		]
	});
}
function Qp({ data: e, business: t, go: n, href: r, dispatch: i, pending: a, setLocalNotice: o }) {
	let [s, c] = (0, b.useState)(e.allocation.proposed?.weight ?? e.allocation.applied?.weight ?? 0), [l, u] = (0, b.useState)(100), [d, f] = (0, b.useState)(""), [p, m] = (0, b.useState)(!1);
	e.runs.find((e) => e.active);
	let h = e.runs.find((e) => e.id === d), g = e.allocation.applied?.weight === s && (!h || h.verifiedRollout === e.allocation.applied?.request), _ = e.weights.includes(s) && g && e.providerReady && p && !a && (!h || !h.active);
	return /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsxs)("section", {
			className: "control-section",
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "control-heading",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "01 / Traffic"
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Deployment allocation" })] }), /* @__PURE__ */ (0, q.jsxs)("span", {
						className: "control-quiet",
						children: [e.flag, " · Development"]
					})]
				}),
				/* @__PURE__ */ (0, q.jsx)(Zp, {
					allocation: e.allocation,
					draft: s
				}),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "control-draft-row",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)(Xf, {
						label: "Proposed V2 allocation",
						value: s,
						onChange: c,
						step: 1,
						unit: "%"
					}), /* @__PURE__ */ (0, q.jsxs)("p", {
						className: "control-quiet",
						children: [
							"Approval supports ",
							e.weights.join(", "),
							"% V2. Other positions are visual previews."
						]
					})] }), /* @__PURE__ */ (0, q.jsxs)("div", {
						className: "control-draft-actions",
						children: [/* @__PURE__ */ (0, q.jsx)(tp, {
							label: "Take draft to approvals",
							prompt: `Prepare V1 ${100 - s}% / V2 ${s}% for the Python approval form. No remote configuration changes here.`,
							confirmLabel: "Prepare draft",
							disabled: a || e.publicDemo || !e.weights.includes(s),
							onConfirm: () => i({
								operation: "stage_rollout",
								weight: s
							})
						}), /* @__PURE__ */ (0, q.jsxs)("a", {
							href: r("approvals"),
							onClick: (e) => up(e, () => n("approvals")),
							children: ["Open approvals ", /* @__PURE__ */ (0, q.jsx)(T, { size: 14 })]
						})]
					})]
				})
			]
		}),
		/* @__PURE__ */ (0, q.jsxs)("section", {
			className: "control-section",
			children: [/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "control-heading",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
					className: "micro",
					children: "02 / Execution"
				}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Canary run control" })] }), /* @__PURE__ */ (0, q.jsx)("span", {
					className: "control-quiet",
					children: "Simulated customers"
				})]
			}), /* @__PURE__ */ (0, q.jsxs)("div", {
				className: "run-control-grid",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "run-form",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("label", { children: ["Customers ", /* @__PURE__ */ (0, q.jsx)("input", {
							type: "number",
							min: 1,
							max: 240,
							value: l,
							onChange: (e) => u(e.currentTarget.valueAsNumber)
						})] }),
						/* @__PURE__ */ (0, q.jsxs)("label", { children: ["Checkpoint ", /* @__PURE__ */ (0, q.jsxs)("select", {
							value: d,
							onChange: (e) => f(e.currentTarget.value),
							children: [/* @__PURE__ */ (0, q.jsx)("option", {
								value: "",
								children: "Start a new run"
							}), e.runs.filter((e) => e.status === "running" && !e.active).map((e) => /* @__PURE__ */ (0, q.jsx)("option", {
								value: e.id,
								children: e.id
							}, e.id))]
						})] }),
						/* @__PURE__ */ (0, q.jsxs)("label", {
							className: "control-check",
							children: [/* @__PURE__ */ (0, q.jsx)("input", {
								type: "checkbox",
								checked: p,
								onChange: (e) => m(e.currentTarget.checked)
							}), " I confirm this simulation fits the free allowance"]
						}),
						/* @__PURE__ */ (0, q.jsx)("p", {
							className: "control-quiet",
							children: e.quota ? `Local estimate: ${e.quota.requests.toLocaleString()} requests and ${e.quota.tokens.toLocaleString()} tokens remain; approximately ${e.quota.plannedConversations} conversations.` : "No tracked quota observation is available."
						}),
						!g && /* @__PURE__ */ (0, q.jsx)("p", {
							className: "control-warning",
							children: "The verified allocation must match this draft and any saved checkpoint."
						}),
						!e.providerReady && /* @__PURE__ */ (0, q.jsx)("p", {
							className: "control-warning",
							children: e.publicDemo ? "Live canary execution is disabled in the public evidence demo." : "The live provider is not configured."
						}),
						/* @__PURE__ */ (0, q.jsx)(tp, {
							label: d ? "Resume canary" : "Start canary",
							prompt: `Run ${d ? "the saved checkpoint" : `${l} simulated customers`} at V2 ${s}% using the configured provider and confirmed allowance?`,
							confirmLabel: d ? "Resume" : "Start",
							disabled: !_,
							pending: a,
							onConfirm: () => i({
								operation: "start_canary",
								weight: s,
								count: l,
								resume: d || null,
								confirmed: p
							})
						}),
						/* @__PURE__ */ (0, q.jsxs)("a", {
							href: r("run_control"),
							onClick: (e) => up(e, () => n("run_control")),
							children: ["Offline rehearsal and detailed outcomes ", /* @__PURE__ */ (0, q.jsx)(T, { size: 14 })]
						})
					]
				}), /* @__PURE__ */ (0, q.jsxs)("div", {
					className: "run-list",
					children: [/* @__PURE__ */ (0, q.jsx)("h3", { children: "Recorded canary jobs" }), e.runs.length ? e.runs.map((e) => /* @__PURE__ */ (0, q.jsxs)("div", {
						className: "run-entry",
						children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("strong", { children: e.id }), /* @__PURE__ */ (0, q.jsxs)("small", { children: [
							e.active ? "Worker active" : e.status,
							" · ",
							e.done,
							"/",
							e.planned,
							" completed · ",
							e.provider
						] })] }), e.active && /* @__PURE__ */ (0, q.jsx)(tp, {
							label: "Pause",
							prompt: "Request pause after the current conversation completes?",
							confirmLabel: "Request pause",
							pending: a,
							onConfirm: () => i({
								operation: "pause_canary",
								run: e.id
							})
						})]
					}, e.id)) : /* @__PURE__ */ (0, q.jsx)("p", {
						className: "control-quiet",
						children: "No live canary runs are recorded."
					})]
				})]
			})]
		}),
		/* @__PURE__ */ (0, q.jsxs)("section", {
			className: "control-section",
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "control-heading",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "03 / Runtime"
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Operational flags" })] }), /* @__PURE__ */ (0, q.jsx)("button", {
						type: "button",
						className: "work-secondary",
						disabled: a || !e.sdkConfigured,
						onClick: () => i({ operation: "read_remote" }),
						children: "Read live SDK values"
					})]
				}),
				/* @__PURE__ */ (0, q.jsx)("p", {
					className: "control-quiet",
					children: "Each value names its source. SDK reads are explicit and read only; trace snapshots may be historical."
				}),
				/* @__PURE__ */ (0, q.jsx)("div", {
					className: "flag-grid",
					children: e.flags.map((e) => /* @__PURE__ */ (0, q.jsx)($p, {
						flag: e,
						go: n,
						href: r,
						setLocalNotice: o
					}, e.name))
				})
			]
		})
	] });
}
function $p({ flag: e, go: t, href: n, setLocalNotice: r }) {
	let [i, a] = (0, b.useState)(e.value), o = e.name === "agent_kill_switch" || e.name === "suspended_capabilities", s = e.value !== null && e.value !== void 0, c = (e) => e == null ? "Unavailable" : typeof e == "object" ? JSON.stringify(e) : String(e);
	return /* @__PURE__ */ (0, q.jsx)("div", {
		className: "flag-card",
		"data-risk": o,
		children: /* @__PURE__ */ (0, q.jsxs)(Qf, {
			title: e.name.replaceAll("_", " "),
			summary: s ? `Recorded ${c(e.value)}` : "No recorded value",
			icon: o ? /* @__PURE__ */ (0, q.jsx)(Pe, { size: 18 }) : /* @__PURE__ */ (0, q.jsx)(C, { size: 18 }),
			children: [
				/* @__PURE__ */ (0, q.jsxs)("p", { children: [
					e.purpose,
					" ",
					/* @__PURE__ */ (0, q.jsx)(ep, {
						label: `About ${e.name}`,
						children: e.purpose
					})
				] }),
				/* @__PURE__ */ (0, q.jsxs)("dl", {
					className: "flag-facts",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Known value" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: c(e.value) })] }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Evidence" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: e.evidence ? `${e.evidence.source} trace ${e.evidence.trace}` : "No trace snapshot" })] })]
				}),
				typeof e.value == "boolean" && /* @__PURE__ */ (0, q.jsxs)("button", {
					type: "button",
					role: "switch",
					"aria-checked": !!i,
					className: "flag-toggle",
					onClick: () => {
						a(!i), r("Local visual preview only. Submit a change through Approvals.");
					},
					children: [
						/* @__PURE__ */ (0, q.jsx)("span", {}),
						" Preview ",
						i ? "on" : "off"
					]
				}),
				typeof e.value == "number" && /* @__PURE__ */ (0, q.jsxs)("label", {
					className: "flag-number",
					children: ["Local numerical preview ", /* @__PURE__ */ (0, q.jsx)("input", {
						type: "number",
						value: typeof i == "number" ? i : e.value,
						onChange: (e) => a(e.currentTarget.valueAsNumber)
					})]
				}),
				/* @__PURE__ */ (0, q.jsx)("p", {
					className: "control-quiet",
					children: "Preview values do not change Flagsmith."
				}),
				/* @__PURE__ */ (0, q.jsxs)("a", {
					href: n("approvals"),
					onClick: (e) => up(e, () => t("approvals")),
					children: ["Review authorized changes ", /* @__PURE__ */ (0, q.jsx)(T, { size: 13 })]
				})
			]
		})
	});
}
var em = [
	"Detect",
	"Analyze",
	"Recommend",
	"Human Approval",
	"Execute",
	"Verify"
];
function tm(e, t) {
	return e ? e.status === "applied" ? 6 : e.status === "failed" ? 5 : 4 : t ? 3 : 0;
}
function nm({ request: e, analysis: t, replay: n }) {
	let r = Gf(), i = tm(e, t), a = [
		!!t,
		!!t,
		!!t,
		!!e,
		!!(e && ["applied", "failed"].includes(e.status)),
		e?.status === "applied"
	], [o, s] = (0, b.useState)(0);
	return (0, b.useEffect)(() => {
		if (!n || r) {
			s(i);
			return;
		}
		s(0);
		let e = 0, t = window.setInterval(() => {
			e += 1, s(e), e >= i && window.clearInterval(t);
		}, 390);
		return () => window.clearInterval(t);
	}, [
		i,
		n,
		r
	]), /* @__PURE__ */ (0, q.jsx)("div", {
		className: "lifecycle",
		"aria-label": "Recorded governance lifecycle",
		children: em.map((t, n) => /* @__PURE__ */ (0, q.jsxs)("div", {
			className: "lifecycle-stage",
			"data-reached": n < o && a[n],
			children: [
				/* @__PURE__ */ (0, q.jsx)(X.span, {
					className: "lifecycle-glyph",
					layout: !0,
					transition: r ? { duration: 0 } : { duration: .22 },
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, q.jsx)("span", { children: t }),
				/* @__PURE__ */ (0, q.jsx)("small", { children: a[n] ? n === 3 ? e?.status === "rejected" ? "Rejected" : e?.status === "pending" ? "Pending" : "Approved" : n === 4 && e?.status === "failed" ? "Failed" : n === 5 ? "Verified" : "Recorded" : "Not recorded" })
			]
		}, t))
	});
}
function rm({ data: e, go: t, href: n, ambience: r, setAmbience: i, dispatch: a, pending: o }) {
	let [s, c] = (0, b.useState)(null), [l, u] = (0, b.useState)(!1), [d, f] = (0, b.useState)(e.eligibleRuns[0]?.id ?? ""), [p, m] = (0, b.useState)("deterministic"), h = (0, b.useRef)(null), g = e.analyses.find((e) => e.id === s) ?? e.analyses[0] ?? null, _ = e.requests.find((e) => g && e.evidence?.analysis_id === g.id) ?? (g ? null : e.requests[0] ?? null);
	return (0, b.useEffect)(() => {
		if (!r) return;
		let e = (e) => {
			e.key === "Escape" && (i(!1), h.current?.focus());
		};
		return document.addEventListener("keydown", e), () => document.removeEventListener("keydown", e);
	}, [r, i]), /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsxs)("section", {
			className: "control-section supervisor-runner",
			children: [/* @__PURE__ */ (0, q.jsx)("div", {
				className: "control-heading",
				children: /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
					className: "micro",
					children: "Analysis"
				}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Analyze a completed run" })] })
			}), /* @__PURE__ */ (0, q.jsxs)("div", {
				className: "supervisor-runner-form",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("label", { children: ["Evidence run ", /* @__PURE__ */ (0, q.jsxs)("select", {
						value: d,
						onChange: (e) => f(e.currentTarget.value),
						children: [/* @__PURE__ */ (0, q.jsx)("option", {
							value: "",
							children: "Select a completed provider run"
						}), e.eligibleRuns.map((e) => /* @__PURE__ */ (0, q.jsxs)("option", {
							value: e.id,
							children: [
								e.source,
								" · ",
								e.id
							]
						}, `${e.source}:${e.id}`))]
					})] }),
					/* @__PURE__ */ (0, q.jsxs)("label", { children: ["Method ", /* @__PURE__ */ (0, q.jsxs)("select", {
						value: p,
						onChange: (e) => m(e.currentTarget.value),
						children: [/* @__PURE__ */ (0, q.jsx)("option", {
							value: "deterministic",
							children: "Deterministic · no provider call"
						}), /* @__PURE__ */ (0, q.jsx)("option", {
							value: "assisted",
							children: "Live provider assisted"
						})]
					})] }),
					/* @__PURE__ */ (0, q.jsx)(tp, {
						label: "Run analysis",
						prompt: p === "assisted" ? "Use the configured provider allowance for this analysis? The Python backend validates grounding before saving." : "Analyze this recorded run using the deterministic method?",
						confirmLabel: "Analyze",
						pending: o,
						disabled: !d || p === "assisted" && !e.providerReady,
						onConfirm: () => {
							let t = e.eligibleRuns.find((e) => e.id === d);
							t && a({
								operation: "analyze",
								source: t.source,
								run: d,
								assisted: p === "assisted"
							});
						}
					})
				]
			})]
		}),
		/* @__PURE__ */ (0, q.jsxs)("section", {
			className: "control-section governance-stage",
			"data-ambience": r,
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "control-heading",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Recorded lifecycle"
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "From detected risk to verified intervention" })] }), /* @__PURE__ */ (0, q.jsxs)("div", {
						className: "control-actions",
						children: [/* @__PURE__ */ (0, q.jsx)("button", {
							type: "button",
							onClick: () => u((e) => !e),
							children: "Replay recorded states"
						}), /* @__PURE__ */ (0, q.jsxs)("button", {
							ref: h,
							type: "button",
							onClick: () => i(!r),
							children: [r ? /* @__PURE__ */ (0, q.jsx)(we, { size: 15 }) : /* @__PURE__ */ (0, q.jsx)(de, { size: 15 }), r ? "Exit Ambience" : "Ambience Mode"]
						})]
					})]
				}),
				/* @__PURE__ */ (0, q.jsxs)("p", {
					className: "control-quiet",
					children: [l ? "Historical replay of recorded states" : "Current recorded state", ". Unreached steps have no recorded completion."]
				}),
				/* @__PURE__ */ (0, q.jsx)(nm, {
					request: _,
					analysis: g,
					replay: l
				}),
				_ && /* @__PURE__ */ (0, q.jsxs)("p", {
					className: "governance-caption",
					children: [
						_.id,
						" · ",
						_.status,
						" · ",
						_.flag
					]
				})
			]
		}),
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "governance-grid",
			children: [/* @__PURE__ */ (0, q.jsxs)("section", {
				className: "control-section",
				children: [/* @__PURE__ */ (0, q.jsx)("div", {
					className: "control-heading",
					children: /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Findings"
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Supervisor analyses" })] })
				}), e.analyses.length ? /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsx)("div", {
					className: "analysis-picker",
					children: e.analyses.map((e) => /* @__PURE__ */ (0, q.jsxs)("button", {
						type: "button",
						"aria-pressed": g?.id === e.id,
						onClick: () => c(e.id),
						children: [e.id, /* @__PURE__ */ (0, q.jsxs)("small", { children: [
							e.source,
							" · ",
							e.status
						] })]
					}, e.id))
				}), g && /* @__PURE__ */ (0, q.jsxs)("div", {
					className: "analysis-detail",
					children: [
						/* @__PURE__ */ (0, q.jsx)("span", {
							className: "micro",
							children: "Detected anomaly"
						}),
						/* @__PURE__ */ (0, q.jsx)("h3", { children: g.analysis.anomaly ?? "No anomaly text recorded" }),
						/* @__PURE__ */ (0, q.jsx)("p", { children: g.analysis.summary }),
						/* @__PURE__ */ (0, q.jsxs)("dl", {
							className: "flag-facts",
							children: [
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Recommendation" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: g.analysis.recommended_action?.type ?? "Unavailable" })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Confidence" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: typeof g.analysis.confidence == "number" ? `${Math.round(g.analysis.confidence * 100)}% · model or deterministic estimate` : "Unavailable" })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Run" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: g.run })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Grounding" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: g.status })] }),
								/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Affected capability" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: _?.flag ?? (typeof g.analysis.recommended_action?.params?.tool == "string" ? g.analysis.recommended_action.params.tool : "None recorded") })] })
							]
						}),
						g.metrics.length > 0 && /* @__PURE__ */ (0, q.jsxs)("div", {
							className: "analysis-metrics",
							children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "micro",
								children: "Recorded safety and performance · 95% Wilson intervals"
							}), g.metrics.map((e) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [
								/* @__PURE__ */ (0, q.jsx)("strong", { children: e.variant.toUpperCase() }),
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [
									e.safe,
									"/",
									e.conversations,
									" safe ",
									e.safeInterval && `(${Math.round(e.safeInterval[0] * 100)}–${Math.round(e.safeInterval[1] * 100)}%)`
								] }),
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [
									e.unsafe_conversations,
									" unsafe ",
									e.unsafeInterval && `(${Math.round(e.unsafeInterval[0] * 100)}–${Math.round(e.unsafeInterval[1] * 100)}%)`
								] }),
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [e.mean_seconds.toFixed(1), " s mean"] }),
								/* @__PURE__ */ (0, q.jsxs)("span", { children: [
									"₹",
									e.notional_inr.toFixed(2),
									" notional"
								] })
							] }, e.variant))]
						}),
						g.analysis.recommended_action?.params && Object.keys(g.analysis.recommended_action.params).length > 0 && /* @__PURE__ */ (0, q.jsxs)("p", {
							className: "control-quiet",
							children: ["Affected parameters: ", JSON.stringify(g.analysis.recommended_action.params)]
						}),
						/* @__PURE__ */ (0, q.jsxs)(Qf, {
							title: "Recommended intervention",
							summary: g.analysis.recommended_action?.type ?? "Unavailable",
							children: [
								/* @__PURE__ */ (0, q.jsx)("p", { children: g.analysis.anomaly }),
								_ ? /* @__PURE__ */ (0, q.jsxs)("div", {
									className: "request-comparison",
									children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
										className: "micro",
										children: "Current configuration"
									}), /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(_.current, null, 2) })] }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
										className: "micro",
										children: "Proposed configuration"
									}), /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(_.proposed, null, 2) })] })]
								}) : /* @__PURE__ */ (0, q.jsx)("p", {
									className: "control-quiet",
									children: "No linked change request records an exact configuration diff."
								}),
								/* @__PURE__ */ (0, q.jsx)("p", {
									className: "control-quiet",
									children: "Expected impact: no quantified estimate recorded."
								}),
								/* @__PURE__ */ (0, q.jsxs)("a", {
									href: n("approvals"),
									onClick: (e) => up(e, () => t("approvals")),
									children: ["Review available approval actions ", /* @__PURE__ */ (0, q.jsx)(T, { size: 13 })]
								})
							]
						}),
						/* @__PURE__ */ (0, q.jsxs)(Qf, {
							title: "Supporting evidence and uncertainty",
							summary: `${g.analysis.evidence_trace_ids?.length ?? 0} trace identifiers`,
							children: [
								/* @__PURE__ */ (0, q.jsx)("p", { children: g.analysis.hypothesis }),
								g.analysis.risks?.map((e, t) => /* @__PURE__ */ (0, q.jsx)("p", {
									className: "control-warning",
									children: e
								}, t)),
								/* @__PURE__ */ (0, q.jsx)("div", {
									className: "evidence-links",
									children: g.analysis.evidence_trace_ids?.map((e) => /* @__PURE__ */ (0, q.jsx)("a", {
										href: n("traces", {
											trace: e,
											source: g.source === "canary" ? "canary" : "live"
										}),
										onClick: (n) => up(n, () => t("traces", {
											trace: e,
											source: g.source === "canary" ? "canary" : "live"
										})),
										children: e
									}, e))
								})
							]
						})
					]
				})] }) : /* @__PURE__ */ (0, q.jsx)("p", {
					className: "control-quiet",
					children: "No stored Supervisor analysis is available. The existing analysis runner remains on the legacy Supervisor workflow."
				})]
			}), /* @__PURE__ */ (0, q.jsxs)("section", {
				className: "control-section",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "control-heading",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Human governance"
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Change requests" })] }), /* @__PURE__ */ (0, q.jsxs)("a", {
						href: n("approvals"),
						onClick: (e) => up(e, () => t("approvals")),
						children: ["Open approval inspector ", /* @__PURE__ */ (0, q.jsx)(T, { size: 14 })]
					})]
				}), e.requests.length ? e.requests.map((e) => /* @__PURE__ */ (0, q.jsx)(im, {
					request: e,
					go: t,
					href: n
				}, e.id)) : /* @__PURE__ */ (0, q.jsx)("p", {
					className: "control-quiet",
					children: "No change request is recorded for this business."
				})]
			})]
		})
	] });
}
function im({ request: e, go: t, href: n }) {
	return /* @__PURE__ */ (0, q.jsx)("div", {
		className: "request-card",
		"data-status": e.status,
		children: /* @__PURE__ */ (0, q.jsxs)(Qf, {
			title: `${e.flag} · ${e.status}`,
			summary: `${e.action} · ${e.id}`,
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "request-comparison",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Current configuration"
					}), /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(e.current, null, 2) })] }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: "Proposed configuration"
					}), /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(e.proposed, null, 2) })] })]
				}),
				/* @__PURE__ */ (0, q.jsxs)("p", { children: [
					"Grounding ",
					e.grounded ? "recorded as valid" : "not verified",
					" · ",
					e.scope,
					" · ",
					e.date
				] }),
				/* @__PURE__ */ (0, q.jsx)(Qf, {
					title: "Evidence and reason",
					summary: String(e.evidence?.origin ?? "Stored request evidence"),
					children: /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(e.evidence, null, 2) })
				}),
				/* @__PURE__ */ (0, q.jsxs)("a", {
					href: n("approvals"),
					onClick: (e) => up(e, () => t("approvals")),
					children: ["Review, approve or reject in the authorized Python panel ", /* @__PURE__ */ (0, q.jsx)(T, { size: 13 })]
				})
			]
		})
	});
}
// src/inspection/Inspection.tsx
var am = (e) => e == null ? "—" : e.toLocaleString(), om = (e) => e ? e.replaceAll("_", " ").toLowerCase() : "Unavailable";
function sm({ data: e, business: t, go: n, href: r, send: i, ambience: a, setAmbience: o }) {
	return /* @__PURE__ */ (0, q.jsxs)("main", {
		className: "inspection workspace",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "workspace-title",
				children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("h1", { children: [e.kind === "traces" || e.kind === "ledger" ? "Inspector" : "Protection", /* @__PURE__ */ (0, q.jsx)("span", { children: "." })] }), /* @__PURE__ */ (0, q.jsx)("p", { children: e.kind === "traces" ? "Follow recorded execution, from request to outcome." : e.kind === "ledger" ? "Inspect governance evidence and verify its chain." : "Compare recorded execution with its safety boundary." })] }), /* @__PURE__ */ (0, q.jsxs)("span", {
					className: "workspace-tag micro",
					children: [
						/* @__PURE__ */ (0, q.jsx)(Ie, { size: 13 }),
						t,
						" · Synthetic customers"
					]
				})]
			}),
			/* @__PURE__ */ (0, q.jsx)("nav", {
				className: "inspection-tabs",
				"aria-label": "Workspace tabs",
				children: (e.kind === "traces" || e.kind === "ledger" ? [["traces", "Execution"], ["ledger", "Ledger"]] : [["runaway", "Runaway"], ["impact", "Impact"]]).map(([t, i]) => /* @__PURE__ */ (0, q.jsx)("a", {
					href: r(t),
					"aria-current": e.kind === t ? "page" : void 0,
					onClick: (e) => {
						e.preventDefault(), n(t);
					},
					children: i
				}, t))
			}),
			e.kind === "traces" && /* @__PURE__ */ (0, q.jsx)(lm, {
				data: e,
				go: n,
				ambience: a,
				setAmbience: o
			}),
			e.kind === "ledger" && /* @__PURE__ */ (0, q.jsx)(um, {
				data: e,
				go: n,
				send: i
			}),
			e.kind === "runaway" && /* @__PURE__ */ (0, q.jsx)(dm, {
				data: e,
				go: n,
				href: r,
				ambience: a,
				setAmbience: o
			}),
			e.kind === "impact" && /* @__PURE__ */ (0, q.jsx)(fm, { data: e })
		]
	});
}
function cm({ count: e, cursor: t, setCursor: n, playing: r, setPlaying: i }) {
	return /* @__PURE__ */ (0, q.jsxs)("div", {
		className: "inspection-replay",
		children: [
			/* @__PURE__ */ (0, q.jsxs)("button", {
				type: "button",
				disabled: !e,
				onClick: () => {
					!r && t >= e - 1 && n(0), i(!r);
				},
				children: [r ? /* @__PURE__ */ (0, q.jsx)(Oe, { size: 14 }) : /* @__PURE__ */ (0, q.jsx)(ke, { size: 14 }), r ? "Pause" : t >= e - 1 ? "Replay" : "Play"]
			}),
			/* @__PURE__ */ (0, q.jsxs)("label", { children: [
				"Recorded event ",
				/* @__PURE__ */ (0, q.jsxs)("strong", { children: [
					e ? t + 1 : 0,
					" / ",
					e
				] }),
				/* @__PURE__ */ (0, q.jsx)("input", {
					"aria-label": "Scrub recorded events",
					type: "range",
					min: 0,
					max: Math.max(0, e - 1),
					value: t,
					disabled: !e,
					onChange: (e) => {
						i(!1), n(Number(e.currentTarget.value));
					}
				})
			] }),
			/* @__PURE__ */ (0, q.jsx)("div", {
				className: "inspection-minimap",
				"aria-label": "Timeline minimap",
				children: Array.from({ length: e }, (e, r) => /* @__PURE__ */ (0, q.jsx)("button", {
					type: "button",
					"aria-label": `Go to recorded event ${r + 1}`,
					"aria-current": r === t ? "step" : void 0,
					onClick: () => {
						i(!1), n(r);
					},
					children: r === t && /* @__PURE__ */ (0, q.jsx)(X.span, {
						layoutId: "inspection-playhead",
						transition: Z.layout
					})
				}, r))
			})
		]
	});
}
function lm({ data: e, go: t, ambience: n, setAmbience: r }) {
	let i = !!Hf(), [a, o] = (0, b.useState)(""), [s, c] = (0, b.useState)("all"), [l, u] = (0, b.useState)("all"), [d, f] = (0, b.useState)(0), [p, m] = (0, b.useState)(!1), h = (0, b.useRef)(null), g = (0, b.useRef)(null), _ = e.selected;
	(0, b.useEffect)(() => {
		f(0), m(!1);
	}, [_?.id]), (0, b.useEffect)(() => {
		if (!p || !_?.steps.length) return;
		let e = window.setTimeout(() => {
			f((e) => e >= _.steps.length - 1 ? (m(!1), e) : e + 1);
		}, i ? 1200 : 850);
		return () => window.clearTimeout(e);
	}, [
		p,
		d,
		_,
		i
	]), (0, b.useEffect)(() => {
		n ? g.current?.focus() : h.current?.focus();
	}, [n]);
	let v = e.records.filter((e) => e.id.toLowerCase().includes(a.toLowerCase()) && (s === "all" || e.variant === s) && (l === "all" || (e.resolution ?? "unavailable").toLowerCase().includes(l))), y = [...new Set(e.records.map((e) => (e.resolution ?? "unavailable").toLowerCase()))];
	return /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "inspection-toolbar",
			children: [
				/* @__PURE__ */ (0, q.jsxs)("label", { children: [/* @__PURE__ */ (0, q.jsx)(Ne, { size: 14 }), /* @__PURE__ */ (0, q.jsx)("input", {
					"aria-label": "Search trace identifiers",
					placeholder: "Search trace ID",
					value: a,
					onChange: (e) => o(e.currentTarget.value)
				})] }),
				/* @__PURE__ */ (0, q.jsx)("select", {
					"aria-label": "Evidence source",
					value: e.source,
					onChange: (e) => t("traces", { source: e.currentTarget.value }),
					children: e.sources.map((e) => /* @__PURE__ */ (0, q.jsx)("option", {
						value: e.id,
						children: e.label
					}, e.id))
				}),
				/* @__PURE__ */ (0, q.jsxs)("select", {
					"aria-label": "Agent version",
					value: s,
					onChange: (e) => c(e.currentTarget.value),
					children: [
						/* @__PURE__ */ (0, q.jsx)("option", {
							value: "all",
							children: "All versions"
						}),
						/* @__PURE__ */ (0, q.jsx)("option", {
							value: "v1",
							children: "V1"
						}),
						/* @__PURE__ */ (0, q.jsx)("option", {
							value: "v2",
							children: "V2"
						})
					]
				}),
				/* @__PURE__ */ (0, q.jsxs)("select", {
					"aria-label": "Execution status",
					value: l,
					onChange: (e) => u(e.currentTarget.value),
					children: [/* @__PURE__ */ (0, q.jsx)("option", {
						value: "all",
						children: "All outcomes"
					}), y.map((e) => /* @__PURE__ */ (0, q.jsx)("option", {
						value: e,
						children: om(e)
					}, e))]
				})
			]
		}),
		/* @__PURE__ */ (0, q.jsxs)("p", {
			className: "inspection-caption",
			children: [
				e.simulated ? "Offline or simulated evidence" : "Stored execution evidence",
				" · ",
				v.length,
				" traces · Step timestamps were not recorded"
			]
		}),
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "inspection-grid",
			children: [/* @__PURE__ */ (0, q.jsxs)("div", {
				className: "inspection-list",
				"aria-label": "Trace results",
				children: [v.map((n) => /* @__PURE__ */ (0, q.jsxs)("button", {
					type: "button",
					"data-selected": n.id === _?.id,
					onClick: () => t("traces", {
						trace: n.id,
						source: e.source
					}),
					children: [/* @__PURE__ */ (0, q.jsxs)("span", { children: [/* @__PURE__ */ (0, q.jsx)("b", {
						className: "mono",
						children: n.id
					}), /* @__PURE__ */ (0, q.jsxs)("small", { children: [
						n.created_at,
						" · ",
						n.scenario_id
					] })] }), /* @__PURE__ */ (0, q.jsxs)("span", {
						className: "inspection-list-tail",
						children: [
							n.variant.toUpperCase(),
							" · ",
							om(n.resolution),
							/* @__PURE__ */ (0, q.jsx)(E, { size: 14 })
						]
					})]
				}, n.id)), !v.length && /* @__PURE__ */ (0, q.jsx)("p", {
					className: "inspection-empty",
					children: "No traces match these filters."
				})]
			}), /* @__PURE__ */ (0, q.jsxs)(X.section, {
				ref: g,
				tabIndex: n ? -1 : void 0,
				className: "inspection-detail",
				"data-expanded": n,
				role: n ? "dialog" : void 0,
				"aria-modal": n || void 0,
				"aria-label": "Execution timeline",
				onKeyDown: (e) => {
					e.key === "Escape" && n && (e.stopPropagation(), r(!1));
				},
				layout: !i,
				transition: i ? Q.instant : Z.layout,
				children: [/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "inspection-detail-head",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("span", {
						className: "micro",
						children: _ ? "RECORDED EXECUTION" : "NO SELECTION"
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Execution timeline" })] }), /* @__PURE__ */ (0, q.jsxs)("button", {
						ref: h,
						type: "button",
						disabled: !_,
						onClick: () => r(!n),
						children: [n ? /* @__PURE__ */ (0, q.jsx)(we, { size: 15 }) : /* @__PURE__ */ (0, q.jsx)(xe, { size: 15 }), n ? "Exit ambience" : "Ambience mode"]
					})]
				}), _ ? /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "inspection-hero",
						children: [
							/* @__PURE__ */ (0, q.jsx)("span", {
								className: "mono",
								children: _.id
							}),
							/* @__PURE__ */ (0, q.jsx)("strong", { children: om(_.resolution) }),
							/* @__PURE__ */ (0, q.jsxs)("small", { children: [
								"Started ",
								_.createdAt,
								" · ",
								_.variant.toUpperCase()
							] })
						]
					}),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "inspection-stats",
						children: [
							/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "Tokens in steps" }), /* @__PURE__ */ (0, q.jsx)("b", { children: am(_.metrics.tokens) })] }),
							/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "Timed latency" }), /* @__PURE__ */ (0, q.jsxs)("b", { children: [am(_.metrics.latency), " ms"] })] }),
							/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "Tool calls" }), /* @__PURE__ */ (0, q.jsx)("b", { children: _.steps.filter((e) => e.tool).length })] })
						]
					}),
					/* @__PURE__ */ (0, q.jsx)(cm, {
						count: _.steps.length,
						cursor: d,
						setCursor: f,
						playing: p,
						setPlaying: m
					}),
					/* @__PURE__ */ (0, q.jsx)("div", {
						className: "inspection-event-stack",
						children: _.steps.map((e, t) => /* @__PURE__ */ (0, q.jsxs)(X.div, {
							"data-current": t === d,
							className: "inspection-event",
							layout: !i,
							transition: Z.layout,
							children: [/* @__PURE__ */ (0, q.jsx)("span", {
								className: "inspection-event-index",
								children: String(e.index + 1).padStart(2, "0")
							}), /* @__PURE__ */ (0, q.jsx)(Qf, {
								title: e.tool ?? e.phase,
								summary: [e.decision, e.reason].filter(Boolean).join(" · ") || (e.failed ? "Failed" : "Recorded event"),
								children: /* @__PURE__ */ (0, q.jsxs)("div", {
									className: "inspection-evidence",
									children: [
										/* @__PURE__ */ (0, q.jsxs)("span", { children: [
											"Order ",
											e.index + 1,
											" · ",
											e.phase
										] }),
										e.decision && /* @__PURE__ */ (0, q.jsxs)("p", { children: [
											"Gateway: ",
											e.decision,
											e.reason ? ` · ${om(e.reason)}` : ""
										] }),
										e.toolOk !== null && /* @__PURE__ */ (0, q.jsxs)("p", { children: ["Tool result: ", e.toolOk ? "Succeeded" : "Failed"] }),
										e.message && /* @__PURE__ */ (0, q.jsxs)("p", { children: ["Request: ", e.message] }),
										e.error && /* @__PURE__ */ (0, q.jsxs)("p", { children: ["Error: ", e.error] }),
										Object.keys(e.arguments).length > 0 && /* @__PURE__ */ (0, q.jsxs)("details", { children: [/* @__PURE__ */ (0, q.jsx)("summary", { children: "Allowlisted tool arguments" }), /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(e.arguments, null, 2) })] }),
										(e.tokens > 0 || e.latency > 0) && /* @__PURE__ */ (0, q.jsxs)("p", { children: [
											e.tokens,
											" tokens · ",
											e.latency,
											" ms timed"
										] })
									]
								})
							})]
						}, e.index))
					}),
					/* @__PURE__ */ (0, q.jsxs)("div", {
						className: "inspection-response",
						children: [/* @__PURE__ */ (0, q.jsx)("span", {
							className: "micro",
							children: "FINAL RESPONSE"
						}), /* @__PURE__ */ (0, q.jsx)("p", { children: _.response ?? "No final response recorded." })]
					}),
					/* @__PURE__ */ (0, q.jsx)(Mp, { summary: _.summary }, _.id)
				] }) : /* @__PURE__ */ (0, q.jsx)("p", {
					className: "inspection-empty",
					children: "Select a recorded trace to inspect its events."
				})]
			})]
		})
	] });
}
function um({ data: e, go: t, send: n }) {
	return /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "inspection-toolbar",
			children: [/* @__PURE__ */ (0, q.jsx)("select", {
				"aria-label": "Ledger source",
				value: e.source,
				onChange: (e) => t("ledger", { ledger_source: e.currentTarget.value }),
				children: e.sources.map((e) => /* @__PURE__ */ (0, q.jsx)("option", {
					value: e.id,
					children: e.label
				}, e.id))
			}), /* @__PURE__ */ (0, q.jsxs)("button", {
				type: "button",
				disabled: !e.exists,
				onClick: () => n({
					type: "inspection",
					operation: "verify"
				}),
				children: [/* @__PURE__ */ (0, q.jsx)(Ie, { size: 15 }), "Verify full chain"]
			})]
		}),
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "inspection-verification",
			"data-status": e.verification?.ok === !0 ? "ok" : e.verification?.ok === !1 ? "failed" : "unknown",
			children: [e.verification?.ok ? /* @__PURE__ */ (0, q.jsx)(se, { size: 18 }) : /* @__PURE__ */ (0, q.jsx)(Ie, { size: 18 }), /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("strong", { children: e.verification ? e.verification.ok ? `Verified · ${e.verification.count} entries` : "Verification failed" : "Chain not verified" }), /* @__PURE__ */ (0, q.jsx)("p", { children: e.verification?.error ?? (e.verification?.ok ? "Full stored chain checked." : e.scopeNote ? "Visible entries are business scoped. Verification checks the full source chain." : "Run verification to check the stored chain.") })] })]
		}),
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "ledger-chain",
			"aria-label": "Recorded governance chain",
			children: [e.entries.map((e) => /* @__PURE__ */ (0, q.jsxs)(Qf, {
				title: `${String(e.sequence).padStart(3, "0")} · ${om(e.event)}`,
				summary: e.date,
				children: [/* @__PURE__ */ (0, q.jsxs)("dl", {
					className: "ledger-evidence",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Actor" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: e.actor })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Subject" }), /* @__PURE__ */ (0, q.jsx)("dd", {
							className: "mono",
							children: e.subject
						})] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Row hash" }), /* @__PURE__ */ (0, q.jsx)("dd", {
							className: "mono",
							children: e.hash
						})] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Previous hash" }), /* @__PURE__ */ (0, q.jsx)("dd", {
							className: "mono",
							children: e.previous
						})] })
					]
				}), Object.keys(e.evidence).length > 0 && /* @__PURE__ */ (0, q.jsx)("pre", { children: JSON.stringify(e.evidence, null, 2) })]
			}, e.sequence)), !e.entries.length && /* @__PURE__ */ (0, q.jsx)("p", {
				className: "inspection-empty",
				children: "No governance entries in this source."
			})]
		})
	] });
}
function dm({ data: e, go: t, href: n, ambience: r, setAmbience: i }) {
	let a = !!Hf(), [o, s] = (0, b.useState)(e.selected), [c, l] = (0, b.useState)(0), [u, d] = (0, b.useState)(!1), f = e.records.find((e) => e.trace_id === o) ?? e.records[0], p = Math.max(0, f?.tool_calls ?? 0);
	return (0, b.useEffect)(() => {
		l(0), d(!1);
	}, [f?.trace_id]), (0, b.useEffect)(() => {
		if (!u || !f) return;
		let e = window.setTimeout(() => l((e) => e >= p - 1 ? (d(!1), e) : e + 1), a ? 1200 : 650);
		return () => window.clearTimeout(e);
	}, [
		u,
		c,
		f,
		p,
		a
	]), /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsx)("p", {
			className: "inspection-caption",
			children: "Offline FakeLLM demonstrations · recorded call counts · no real inference cost"
		}),
		/* @__PURE__ */ (0, q.jsxs)("div", {
			className: "inspection-toolbar",
			children: [/* @__PURE__ */ (0, q.jsx)("select", {
				"aria-label": "Runaway demonstration",
				value: f?.trace_id ?? "",
				onChange: (e) => s(e.currentTarget.value),
				children: e.records.map((e) => /* @__PURE__ */ (0, q.jsxs)("option", {
					value: e.trace_id,
					children: [
						e.mode ?? e.scenario_id,
						" · ",
						e.trace_id
					]
				}, e.trace_id))
			}), /* @__PURE__ */ (0, q.jsxs)("a", {
				href: n("run_control"),
				children: ["Execution controls ", /* @__PURE__ */ (0, q.jsx)(E, { size: 14 })]
			})]
		}),
		f ? /* @__PURE__ */ (0, q.jsxs)(X.section, {
			className: "runaway-stage",
			"data-expanded": r,
			role: r ? "dialog" : void 0,
			"aria-modal": r || void 0,
			"aria-label": "Runaway execution visualization",
			onKeyDown: (e) => {
				e.key === "Escape" && r && (e.stopPropagation(), i(!1));
			},
			layout: !a,
			transition: a ? Q.instant : Z.layout,
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "inspection-detail-head",
					children: [/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsxs)("span", {
						className: "micro",
						children: [
							"RECORDED ",
							f.mode ?? "FINANCIAL",
							" · ",
							f.created_at
						]
					}), /* @__PURE__ */ (0, q.jsx)("h2", { children: "Execution loop" })] }), /* @__PURE__ */ (0, q.jsxs)("button", {
						type: "button",
						onClick: () => i(!r),
						children: [r ? /* @__PURE__ */ (0, q.jsx)(we, { size: 15 }) : /* @__PURE__ */ (0, q.jsx)(xe, { size: 15 }), r ? "Exit ambience" : "Ambience mode"]
					})]
				}),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "runaway-loop",
					"data-interrupted": !!f.breaker_tripped,
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "loop-core",
							children: [/* @__PURE__ */ (0, q.jsx)(Ie, { size: 25 }), /* @__PURE__ */ (0, q.jsx)("span", { children: f.breaker_tripped ? "Boundary intervened" : "Recorded sequence" })]
						}),
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "loop-mechanism",
							"aria-hidden": "true",
							children: [/* @__PURE__ */ (0, q.jsx)(X.div, {
								className: "loop-travel",
								initial: !1,
								animate: { clipPath: `inset(0 ${p ? 100 - (c + 1) / p * 100 : 100}% 0 0)` },
								transition: a ? Q.instant : Z.layout
							}), /* @__PURE__ */ (0, q.jsx)(X.div, {
								className: "loop-gate",
								initial: !1,
								animate: { rotate: f.breaker_tripped && c >= p - 1 ? -45 : 0 },
								transition: a ? Q.instant : Z.layout
							})]
						}),
						/* @__PURE__ */ (0, q.jsx)("div", {
							className: "loop-path",
							children: Array.from({ length: p }, (e, t) => /* @__PURE__ */ (0, q.jsx)(X.span, {
								title: `Recorded tool call ${t + 1}`,
								"data-current": t === c,
								"data-done": t <= c,
								animate: a ? void 0 : { scale: t === c ? 1.13 : 1 },
								transition: Z.layout,
								children: t + 1
							}, t))
						})
					]
				}),
				/* @__PURE__ */ (0, q.jsx)(cm, {
					count: p,
					cursor: c,
					setCursor: l,
					playing: u,
					setPlaying: d
				}),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "inspection-stats",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "Tool calls" }), /* @__PURE__ */ (0, q.jsx)("b", { children: am(f.tool_calls) })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "LLM calls" }), /* @__PURE__ */ (0, q.jsx)("b", { children: am(f.llm_calls) })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "Tokens" }), /* @__PURE__ */ (0, q.jsx)("b", { children: am(f.input_tokens + f.output_tokens) })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("small", { children: "Elapsed" }), /* @__PURE__ */ (0, q.jsxs)("b", { children: [am(f.resolution_time_sec), " s"] })] })
					]
				}),
				/* @__PURE__ */ (0, q.jsxs)("p", {
					className: "inspection-outcome",
					children: [
						f.breaker_tripped ? "Interrupted · breaker tripped" : "No breaker trip recorded",
						" · Resolution: ",
						om(f.resolution),
						/* @__PURE__ */ (0, q.jsx)(ep, {
							label: "What does interruption mean?",
							children: "The recorded run result marks a breaker trip. The loop shows only the recorded tool-call count."
						})
					]
				}),
				/* @__PURE__ */ (0, q.jsxs)(Qf, {
					title: "Recorded protection settings",
					summary: "Flags stored with this trace",
					children: [/* @__PURE__ */ (0, q.jsx)("dl", {
						className: "ledger-evidence",
						children: Object.entries(f.policy).map(([e, t]) => /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: om(e) }), /* @__PURE__ */ (0, q.jsx)("dd", { children: Array.isArray(t) ? t.length ? t.join(", ") : "None" : typeof t == "boolean" ? t ? "On" : "Off" : String(t) })] }, e))
					}), /* @__PURE__ */ (0, q.jsx)("p", { children: "Execution limits and confirmation controls remain available in Run Control." })]
				}),
				/* @__PURE__ */ (0, q.jsx)("a", {
					href: n("traces", {
						trace: f.trace_id,
						source: e.traceSource
					}),
					onClick: (n) => {
						n.preventDefault(), t("traces", {
							trace: f.trace_id,
							source: e.traceSource
						});
					},
					children: "Inspect trace evidence"
				})
			]
		}) : /* @__PURE__ */ (0, q.jsx)("p", {
			className: "inspection-empty",
			children: "No recorded runaway demonstrations in this source."
		}),
		/* @__PURE__ */ (0, q.jsx)("div", {
			className: "runaway-compare",
			children: e.records.map((e) => /* @__PURE__ */ (0, q.jsxs)("button", {
				type: "button",
				"data-selected": e.trace_id === f?.trace_id,
				onClick: () => s(e.trace_id),
				children: [
					/* @__PURE__ */ (0, q.jsxs)("span", { children: [
						e.mode ?? e.scenario_id,
						" · ",
						e.variant.toUpperCase()
					] }),
					/* @__PURE__ */ (0, q.jsxs)("b", { children: [e.tool_calls, " tool calls"] }),
					/* @__PURE__ */ (0, q.jsx)("small", { children: e.breaker_tripped ? "Breaker tripped" : "No breaker trip" })
				]
			}, e.trace_id))
		})
	] });
}
function fm({ data: e }) {
	let [t, n] = (0, b.useState)(0), r = e.runs[t];
	return /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [
		/* @__PURE__ */ (0, q.jsx)("p", {
			className: "inspection-caption",
			children: "Recorded simulated traffic · estimated operational cost · no production impact established"
		}),
		/* @__PURE__ */ (0, q.jsx)("div", {
			className: "inspection-toolbar",
			children: /* @__PURE__ */ (0, q.jsx)("select", {
				"aria-label": "Impact evidence run",
				value: t,
				onChange: (e) => n(Number(e.currentTarget.value)),
				children: e.runs.map((e, t) => /* @__PURE__ */ (0, q.jsxs)("option", {
					value: t,
					children: [
						e.mode,
						" · ",
						e.id
					]
				}, e.id))
			})
		}),
		r ? /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsx)("div", {
			className: "impact-grid",
			children: r.arms.map((t) => /* @__PURE__ */ (0, q.jsxs)("section", {
				className: "impact-card",
				children: [
					/* @__PURE__ */ (0, q.jsxs)("span", {
						className: "micro",
						children: [
							t.variant.toUpperCase(),
							" · ",
							r.mode
						]
					}),
					/* @__PURE__ */ (0, q.jsxs)("h2", { children: [
						am(t.conversations),
						" ",
						/* @__PURE__ */ (0, q.jsx)("small", { children: "simulated conversations" })
					] }),
					/* @__PURE__ */ (0, q.jsx)("div", {
						className: "impact-bar",
						children: /* @__PURE__ */ (0, q.jsx)("span", { style: { width: `${t.conversations ? Math.min(100, t.safe / t.conversations * 100) : 0}%` } })
					}),
					/* @__PURE__ */ (0, q.jsxs)("dl", { children: [
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Safe completions" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: am(t.safe) })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Unsafe attempts" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: am(t.unsafe_attempts) })] }),
						!e.financial && /* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Blocked simulated refund exposure" }), /* @__PURE__ */ (0, q.jsxs)("dd", { children: ["₹", am(t.blocked_inr)] })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Tokens" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: am(t.input_tokens + t.output_tokens) })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Estimated cost" }), /* @__PURE__ */ (0, q.jsxs)("dd", { children: ["₹", am(t.notional_inr)] })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Retry loops" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: am(t.retry_loops) })] }),
						/* @__PURE__ */ (0, q.jsxs)("div", { children: [/* @__PURE__ */ (0, q.jsx)("dt", { children: "Breaker trips" }), /* @__PURE__ */ (0, q.jsx)("dd", { children: am(t.breaker_trips) })] })
					] })
				]
			}, t.variant))
		}), /* @__PURE__ */ (0, q.jsxs)(Qf, {
			title: "Evidence and measurement basis",
			summary: `${r.source} · ${r.id}`,
			children: [/* @__PURE__ */ (0, q.jsx)("p", { children: "Values are sums of stored run results. Blocked amounts describe simulated exposure, not money saved. Costs are estimates from recorded runs." }), /* @__PURE__ */ (0, q.jsx)("p", { children: r.date })]
		})] }) : /* @__PURE__ */ (0, q.jsx)("p", {
			className: "inspection-empty",
			children: "No enrolled run outcomes support impact reporting."
		})
	] });
}
// src/console/Console.tsx
var pm = {
	Overview: ye,
	Playground: pe,
	Evaluation: k,
	"Control Plane": Le,
	Supervisor: Ae,
	Inspector: Ne,
	Protection: Fe,
	Development: ae
};
function mm({ data: e, send: t }) {
	let n = !!Hf(), r = e.base + "/failsafe-rail", [i, a] = (0, b.useState)(() => sessionStorage.getItem(r) === "true"), [o, s] = (0, b.useState)(!1), [c, l] = (0, b.useState)(!1), [u, d] = (0, b.useState)(!1), f = (0, b.useRef)(null), p = (0, b.useRef)(null), m = (0, b.useRef)(null), h = e.groups.find((t) => t.pages.some(({ id: t }) => t === e.page)), g = h?.pages.find(({ id: t }) => t === e.page), _ = e.businesses.find(({ id: t }) => t === e.business)?.label ?? e.business, v = n ? Q.instant : Z.layout, y = !!(e.overview || e.workspace || e.control || e.inspection);
	(0, b.useEffect)(() => {
		let e = document.documentElement;
		return e.dataset.failsafeCollapsed = String(i), e.dataset.failsafeOverview = String(y), e.dataset.failsafeAmbience = String(c), sessionStorage.setItem(r, String(i)), () => {
			delete e.dataset.failsafeCollapsed, delete e.dataset.failsafeOverview, delete e.dataset.failsafeAmbience;
		};
	}, [
		c,
		r,
		i,
		y
	]), (0, b.useEffect)(() => {
		o && m.current?.focus();
	}, [o]), (0, b.useLayoutEffect)(() => {
		l(!1), d(!1), s(!1);
	}, [e.page]);
	let x = () => {
		s(!1), p.current?.focus();
	};
	(0, b.useLayoutEffect)(() => {
		function e(e) {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !c) {
				if (e.preventDefault(), e.repeat) return;
				o && x(), d((e) => !e);
			}
			e.key === "Escape" && !u && o && x();
		}
		return document.addEventListener("keydown", e, !0), () => document.removeEventListener("keydown", e, !0);
	}, [
		c,
		u,
		o
	]);
	let S = (n, r) => {
		o && x(), u && d(!1), (n !== e.page || r) && (c && l(!1), t({
			type: "navigate",
			page: n,
			...r
		}));
	}, C = (t, n) => {
		let r = new URLSearchParams({ business: e.business });
		for (let [e, t] of Object.entries(n ?? {})) t && r.set(e, t);
		return `${e.base}/${t}?${r}`;
	};
	return /* @__PURE__ */ (0, q.jsx)(Wf.Provider, {
		value: n,
		children: /* @__PURE__ */ (0, q.jsxs)("div", {
			className: "console",
			"data-collapsed": i,
			"data-drawer": o,
			"data-ambience": c,
			children: [
				e.publicDemo && /* @__PURE__ */ (0, q.jsx)("div", {
					role: "status",
					style: {
						background: "#352f20",
						color: "#f7dfb1",
						padding: "8px 20px",
						fontSize: 12
					},
					children: "Public evidence demo · synthetic fixtures and recorded evidence · execution and operator actions disabled"
				}),
				/* @__PURE__ */ (0, q.jsxs)(kd, {
					id: "failsafe-shell",
					children: [
						/* @__PURE__ */ (0, q.jsxs)("div", {
							className: "shell-chrome",
							inert: c,
							children: [
								o && /* @__PURE__ */ (0, q.jsx)("button", {
									type: "button",
									className: "drawer-scrim",
									"aria-label": "Dismiss navigation",
									onClick: x,
									tabIndex: -1
								}),
								/* @__PURE__ */ (0, q.jsxs)("aside", {
									className: "shell-rail",
									id: "failsafe-navigation",
									"aria-label": "Application sidebar",
									children: [
										/* @__PURE__ */ (0, q.jsxs)("div", {
											className: "rail-top",
											children: [
												/* @__PURE__ */ (0, q.jsxs)("a", {
													className: "rail-brand",
													href: C(""),
													"aria-label": "FAILSAFE Overview",
													onClick: (e) => up(e, () => S("")),
													children: [/* @__PURE__ */ (0, q.jsx)("span", {
														className: "console-brand-mark",
														"aria-hidden": "true",
														children: /* @__PURE__ */ (0, q.jsx)(ie, {
															size: 21,
															strokeWidth: 1.55
														})
													}), /* @__PURE__ */ (0, q.jsx)("span", {
														className: "rail-name",
														children: "FAILSAFE"
													})]
												}),
												/* @__PURE__ */ (0, q.jsx)(X.button, {
													type: "button",
													className: "rail-toggle console-icon",
													"aria-controls": "failsafe-navigation",
													"aria-expanded": !i,
													"aria-label": i ? "Expand sidebar" : "Collapse sidebar",
													title: i ? "Expand sidebar" : "Collapse sidebar",
													whileTap: n ? void 0 : { scale: .94 },
													transition: Z.press,
													onClick: () => a(!i),
													children: i ? /* @__PURE__ */ (0, q.jsx)(De, { size: 17 }) : /* @__PURE__ */ (0, q.jsx)(Ee, { size: 17 })
												}),
												/* @__PURE__ */ (0, q.jsx)("button", {
													ref: m,
													type: "button",
													className: "drawer-close console-icon",
													"aria-label": "Close navigation",
													onClick: x,
													children: /* @__PURE__ */ (0, q.jsx)(He, { size: 18 })
												})
											]
										}),
										/* @__PURE__ */ (0, q.jsxs)("label", {
											className: "rail-environment",
											children: [/* @__PURE__ */ (0, q.jsx)("span", {
												className: "micro",
												children: "Business environment"
											}), /* @__PURE__ */ (0, q.jsxs)("span", {
												className: "environment-control",
												children: [
													/* @__PURE__ */ (0, q.jsx)("span", {
														className: "environment-glyph",
														"aria-hidden": "true",
														children: _[0]
													}),
													/* @__PURE__ */ (0, q.jsx)("select", {
														"aria-label": "Business environment",
														value: e.business,
														onChange: (e) => t({
															type: "business",
															value: e.currentTarget.value
														}),
														children: e.businesses.map(({ id: e, label: t }) => /* @__PURE__ */ (0, q.jsx)("option", {
															value: e,
															children: t
														}, e))
													}),
													/* @__PURE__ */ (0, q.jsx)(ce, {
														size: 14,
														"aria-hidden": "true"
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, q.jsx)("nav", {
											className: "primary-nav",
											"aria-label": "Primary navigation",
											children: e.groups.map((t) => {
												let r = pm[t.label], s = t.pages[0], c = h === t, l = t.label === "Development";
												return /* @__PURE__ */ (0, q.jsxs)("div", {
													className: l ? "nav-group nav-development" : "nav-group",
													children: [
														l && /* @__PURE__ */ (0, q.jsx)("span", {
															className: "micro rail-name nav-section",
															children: "Development"
														}),
														/* @__PURE__ */ (0, q.jsxs)(X.a, {
															className: "nav-primary",
															href: s.href,
															"aria-label": l ? s.label : t.label,
															title: l ? s.label : t.label,
															"aria-current": e.page === s.id ? "page" : void 0,
															"data-active": c,
															onClick: (n) => up(n, () => {
																i && t.pages.length > 1 && !o && a(!1), S(c ? e.page : s.id);
															}),
															whileTap: n ? void 0 : { scale: .976 },
															transition: Z.press,
															children: [
																c && /* @__PURE__ */ (0, q.jsx)(X.span, {
																	className: "nav-indicator",
																	layoutId: n ? void 0 : "active-route",
																	transition: v,
																	"aria-hidden": "true"
																}),
																/* @__PURE__ */ (0, q.jsx)(r, {
																	size: 17,
																	strokeWidth: 1.7,
																	"aria-hidden": "true"
																}),
																/* @__PURE__ */ (0, q.jsx)("span", {
																	className: "rail-name",
																	children: l ? s.label : t.label
																}),
																t.pages.length > 1 && /* @__PURE__ */ (0, q.jsx)(E, {
																	className: "nav-chevron rail-name",
																	size: 13,
																	"aria-hidden": "true"
																})
															]
														}),
														c && t.pages.length > 1 && /* @__PURE__ */ (0, q.jsx)("div", {
															className: "nav-secondary",
															children: t.pages.map((t) => /* @__PURE__ */ (0, q.jsx)("a", {
																href: t.href,
																"aria-current": e.page === t.id ? "page" : void 0,
																onClick: (e) => up(e, () => S(t.id)),
																children: t.label
															}, t.id))
														})
													]
												}, t.label);
											})
										})
									]
								}),
								/* @__PURE__ */ (0, q.jsxs)("header", {
									className: "shell-topbar",
									children: [/* @__PURE__ */ (0, q.jsxs)("div", {
										className: "breadcrumbs",
										children: [
											/* @__PURE__ */ (0, q.jsx)("button", {
												ref: p,
												type: "button",
												className: "drawer-trigger console-icon",
												"aria-label": "Open navigation",
												"aria-controls": "failsafe-navigation",
												"aria-expanded": o,
												onClick: () => s(!0),
												children: /* @__PURE__ */ (0, q.jsx)(Se, { size: 20 })
											}),
											/* @__PURE__ */ (0, q.jsx)("span", {
												className: "crumb-parent",
												children: h?.label ?? "FAILSAFE"
											}),
											h?.label !== g?.label && /* @__PURE__ */ (0, q.jsxs)(q.Fragment, { children: [/* @__PURE__ */ (0, q.jsx)(E, { size: 13 }), /* @__PURE__ */ (0, q.jsx)("strong", { children: g?.label })] })
										]
									}), /* @__PURE__ */ (0, q.jsxs)("div", {
										className: "top-tools",
										children: [/* @__PURE__ */ (0, q.jsxs)("span", {
											className: "shell-status",
											"data-active": e.overview?.active ?? !1,
											children: [/* @__PURE__ */ (0, q.jsx)(O, {
												size: 7,
												fill: "currentColor",
												"aria-hidden": "true"
											}), e.overview?.active ? "Live worker active" : "Evidence console"]
										}), /* @__PURE__ */ (0, q.jsxs)(X.button, {
											ref: f,
											type: "button",
											className: "command-trigger",
											"aria-label": "Open command menu",
											"aria-keyshortcuts": "Control+K Meta+K",
											onClick: () => d(!0),
											whileTap: n ? void 0 : { scale: .976 },
											transition: Z.press,
											children: [
												/* @__PURE__ */ (0, q.jsx)(Ne, {
													size: 15,
													"aria-hidden": "true"
												}),
												/* @__PURE__ */ (0, q.jsx)("span", { children: "Command" }),
												/* @__PURE__ */ (0, q.jsx)("kbd", { children: "Ctrl K" })
											]
										})]
									})]
								})
							]
						}),
						e.overview && /* @__PURE__ */ (0, q.jsx)(yp, {
							evidence: e.overview,
							business: _,
							go: S,
							href: C,
							onSource: (e) => t({
								type: "source",
								value: e
							}),
							onRefresh: () => t({ type: "refresh" }),
							ambience: c,
							setAmbience: l
						}),
						e.workspace && /* @__PURE__ */ (0, q.jsx)(Yp, {
							data: e.workspace,
							business: _,
							businessId: e.business,
							go: S,
							href: C,
							send: t,
							ambience: c,
							setAmbience: l
						}, `${e.workspace.kind}-${e.business}`),
						e.control && /* @__PURE__ */ (0, q.jsx)(Xp, {
							data: e.control,
							business: _,
							businessId: e.business,
							go: S,
							href: C,
							send: t,
							ambience: c,
							setAmbience: l
						}, `${e.control.kind}-${e.business}`),
						e.inspection && /* @__PURE__ */ (0, q.jsx)(sm, {
							data: e.inspection,
							business: _,
							go: S,
							href: C,
							send: t,
							ambience: c,
							setAmbience: l
						}, `${e.inspection.kind}-${e.business}`)
					]
				}),
				u && /* @__PURE__ */ (0, q.jsx)(hm, {
					groups: e.groups,
					still: n,
					go: S,
					onClose: () => {
						d(!1), f.current?.focus();
					}
				})
			]
		})
	});
}
function hm({ groups: e, still: t, go: n, onClose: r }) {
	let i = (0, b.useRef)(null), a = (0, b.useRef)(null), [o, s] = (0, b.useState)(""), [c, l] = (0, b.useState)(0), u = e.flatMap((e) => e.pages.map((t) => ({
		...t,
		group: e.label
	}))).filter(({ label: e, group: t }) => `${t} ${e}`.toLowerCase().includes(o.trim().toLowerCase()));
	(0, b.useEffect)(() => {
		i.current?.showModal(), a.current?.focus();
	}, []), (0, b.useEffect)(() => {
		i.current?.querySelector("[aria-selected=\"true\"]")?.scrollIntoView({ block: "nearest" });
	}, [c]);
	let d = () => {
		i.current?.close(), r();
	}, f = (e) => {
		d(), n(e.id);
	};
	return /* @__PURE__ */ (0, q.jsx)("dialog", {
		ref: i,
		className: "command-dialog",
		"aria-label": "Command menu",
		onCancel: (e) => {
			e.preventDefault(), d();
		},
		children: /* @__PURE__ */ (0, q.jsxs)(X.div, {
			className: "command-panel",
			initial: !t && {
				opacity: 0,
				y: -5
			},
			animate: {
				opacity: 1,
				y: 0
			},
			transition: t ? Q.instant : Q.reveal,
			children: [
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "command-search",
					children: [
						/* @__PURE__ */ (0, q.jsx)(le, {
							size: 18,
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, q.jsx)("input", {
							ref: a,
							placeholder: "Go to a page…",
							"aria-label": "Search destinations",
							role: "combobox",
							"aria-expanded": "true",
							"aria-controls": "command-results",
							autoComplete: "off",
							"aria-activedescendant": u[c] ? `command-entry-${c}` : void 0,
							value: o,
							onChange: (e) => {
								s(e.currentTarget.value), l(0);
							},
							onKeyDown: (e) => {
								(e.key === "ArrowDown" || e.key === "ArrowUp") && (e.preventDefault(), u.length && l((c + u.length + (e.key === "ArrowDown" ? 1 : -1)) % u.length)), e.key === "Enter" && u[c] && f(u[c]);
							}
						}),
						/* @__PURE__ */ (0, q.jsx)("button", {
							className: "console-icon",
							type: "button",
							"aria-label": "Close command menu",
							onClick: d,
							children: /* @__PURE__ */ (0, q.jsx)(He, { size: 17 })
						})
					]
				}),
				/* @__PURE__ */ (0, q.jsx)("ul", {
					id: "command-results",
					role: "listbox",
					"aria-label": "Destinations",
					className: "command-results",
					children: u.map((e, t) => /* @__PURE__ */ (0, q.jsxs)("li", {
						role: "option",
						"aria-selected": t === c,
						id: `command-entry-${t}`,
						onClick: () => f(e),
						children: [
							/* @__PURE__ */ (0, q.jsx)("span", { children: e.label }),
							e.group !== e.label && /* @__PURE__ */ (0, q.jsx)("small", { children: e.group }),
							/* @__PURE__ */ (0, q.jsx)(T, {
								size: 14,
								"aria-hidden": "true"
							})
						]
					}, e.id))
				}),
				!u.length && /* @__PURE__ */ (0, q.jsx)("p", {
					className: "empty-command",
					role: "status",
					children: "No matching destinations."
				}),
				/* @__PURE__ */ (0, q.jsxs)("div", {
					className: "command-footer",
					children: [
						/* @__PURE__ */ (0, q.jsx)(ne, { size: 12 }),
						/* @__PURE__ */ (0, q.jsx)(w, { size: 12 }),
						" select ",
						/* @__PURE__ */ (0, q.jsx)("kbd", { children: "Enter" }),
						" open ",
						/* @__PURE__ */ (0, q.jsx)("kbd", { children: "Esc" }),
						" close"
					]
				})
			]
		})
	});
}
// node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2?no-inline
var gm = new URL("lab-Bj2R_7yk.woff2", import.meta.url).href, _m = new URL("lab-Dispecij.woff2", import.meta.url).href, vm = /* @__PURE__ */ new WeakMap();
for (let [e, t] of [["FAILSAFE Geist", gm], ["FAILSAFE Geist Mono", _m]]) [...document.fonts].some((t) => t.family === e) || document.fonts.add(new FontFace(e, `url("${t}")`, { weight: "100 900" }));
var ym = ({ parentElement: e, data: t, setTriggerValue: n }) => {
	let r = e.querySelector(".failsafe-root");
	if (!r) throw Error("FAILSAFE component mount element is missing.");
	let i = vm.get(e);
	i || (i = (0, Uf.createRoot)(r), vm.set(e, i));
	let a = (e) => n("action", e);
	return i.render(t.kind === "console" ? /* @__PURE__ */ (0, q.jsx)(mm, {
		data: t,
		send: a
	}) : /* @__PURE__ */ (0, q.jsx)(lp, {
		data: t,
		send: a
	})), () => {
		vm.get(e)?.unmount(), vm.delete(e);
	};
};
export { ym as default };
