import * as assert from '@barchart/common-js/lang/assert.js';
import * as is from '@barchart/common-js/lang/is.js';
import * as promise from '@barchart/common-js/lang/promise.js';

import Disposable from '@barchart/common-js/lang/Disposable.js';

import log4js from 'log4js';
import * as uuid from 'uuid';

const logger = log4js.getLogger('common-node/database/postgres/Client');

let queryCounter = 0;

/**
 * An abstract class for executing queries against a Postgres database.
 *
 * @public
 * @abstract
 * @sealed
 */
export default class Client extends Disposable {
	#id;
	#pgClient;
	#preparedStatementMap;

	/**
	 * @param {*} pgClient - The pg client.
	 * @param {Object=} preparedStatementMap - The prepared statement map (statement name to query text).
	 */
	constructor(pgClient, preparedStatementMap = {}) {
		super();

		assert.argumentIsRequired(pgClient, 'pgClient');
		assert.argumentIsRequired(preparedStatementMap, 'preparedStatementMap');

		this.#id = uuid.v4();
		this.#pgClient = pgClient;
		this.#preparedStatementMap = preparedStatementMap;
	}

	/**
	 * A unique identifier to identify the client.
	 *
	 * @public
	 * @returns {string}
	 */
	get id() {
		return this.#id;
	}

	/**
	 * Executes a query.
	 *
	 * @public
	 * @async
	 * @param {string} query
	 * @param {Array=} parameters
	 * @param {string=} name
	 * @returns {Promise<object[]>}
	 */
	async query(query, parameters, name) {
		if (this.disposed) {
			throw `Unable to execute Postgres query, the ${this.toString()} has been disposed`;
		}

		assert.argumentIsRequired(query, 'query', String);
		assert.argumentIsOptional(name, 'name', String);

		return promise.build((resolveCallback, rejectCallback) => {
			const queryObject = {
				values: parameters || []
			};

			if (is.string(name)) {
				queryObject.name = name;

				if (!Object.hasOwn(this.#preparedStatementMap, name)) {
					this.#preparedStatementMap[name] = query;
				}

				queryObject.text = this.#preparedStatementMap[name];
			} else {
				queryObject.text = query;
			}

			queryCounter = queryCounter + 1;

			const queryCount = queryCounter;

			logger.debug('Executing query [', queryCount, '] from client [', this.#id, ']');
			logger.trace('Executing query [', queryCount, '] from client [', this.#id, ']', queryObject);

			this.#pgClient.query(queryObject, (err, result) => {
				if (err) {
					logger.debug('Query [', queryCount, '] from client [', this.#id, '] failed ');

					rejectCallback(err);
				} else {
					logger.debug('Query [', queryCount, '] from client [', this.#id, '] finished');

					resolveCallback(result);
				}
			});
		});
	}

	/**
	 * Disposes the current client and waits on any cleanup work
	 * to complete.
	 *
	 * @public
	 * @async
	 * @returns {Promise<void>}
	 */
	async disposeAsync() {
		this.dispose();

		return this._onDisposeAsync();
	}

	/**
	 * @protected
	 * @async
	 * @returns {Promise<void>}
	 */
	async _onDisposeAsync() {

	}

	/**
	 * @protected
	 * @override
	 */
	_onDispose() {
		this.#pgClient = null;
	}

	/**
	 * Returns a string representation.
	 *
	 * @public
	 * @returns {string}
	 */
	toString() {
		return '[Client]';
	}
}
