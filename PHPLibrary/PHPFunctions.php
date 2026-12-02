<?php
/*
	This is a library file with misc functions relating to the primes program.
*/

if (file_exists ("PHPLibrary")) {
	require_once("PHPLibrary/Logging.php");
} else {
	require_once("Logging.php");
}


//-------- -------- -------- -------- -------- -------- -------- -------- 

//Translates a value into a boolean.
//Returns null in the event of an error.
function equateToBoolean ($input) {
	if ($input === true) {
		return true;
	} else if ($input === false) {
		return false;
	} else if ($input === 1) {
		return true;
	} else if ($input === 0) {
		return false;
	} else if (is_string($input) && strtolower($input) === "true") {
		return true;
	} else if (is_string($input) && strtolower($input) === "false") {
		return false;
	} else {
		return null;
	}
}


//Copies over only the supported indices etc.
//Sanitizes the ones that do get copied over.
function sanitizePrime ($raw) {
	
	//We'll only pass along certain whitelisted indices.
	//Note that this has the downside of requiring that this be updated whenever a new field is added.
	$processed = [];
	if (isset ($raw["Name"])) {
		$processed["Name"] = whitelistCharacters($raw["Name"], "string");
	}
	if (isset ($raw["OldName"])) {
		$processed["OldName"] = whitelistCharacters($raw["OldName"], "string");
	}
	if (isset ($raw["IsVaulted"])) {
		$processed["IsVaulted"] = equateToBoolean($raw["IsVaulted"]);
	}
	if (isset ($raw["IsResurgence"])) {
		$processed["IsResurgence"] = equateToBoolean($raw["IsResurgence"]);
	}
	if (isset ($raw["IsOwned"])) {
		$processed["IsOwned"] = equateToBoolean($raw["IsOwned"]);
	}
	if (isset ($raw["Blueprint"])) {
		$processed["Blueprint"] = whitelistCharacters($raw["Blueprint"], "numeric");
	}
	
	if (isset ($raw["Components"]) && is_array ($raw["Components"])) {
		$processed["Components"] = [];
		
		for ($a = 0; $a < count($raw["Components"]); $a++) {
			//Should have 2 indices: Name (string) and Qty (int).
			$rawComponent = $raw["Components"][$a];
			$sanitized = [];
			if (isset ($rawComponent["Name"])) {
				$sanitized["Name"] = whitelistCharacters($rawComponent["Name"]);
			}
			if (isset ($rawComponent["Qty"])) {
				$sanitized["Qty"] = whitelistCharacters($rawComponent["Qty"]);
			}
			if (isset ($rawComponent["Needed"])) {
				$sanitized["Needed"] = whitelistCharacters($rawComponent["Needed"]);
			}
			if (isset ($rawComponent["Owned"])) {
				$sanitized["Owned"] = whitelistCharacters($rawComponent["Owned"]);
			}
			if (count($sanitized) > 0) {
				array_push ($processed["Components"], $sanitized);
			} else {
				writeLog("Error: could not sanitize component: ".json_encode ($rawComponent));
				//We'll just skip it, rather than quitting.
			}
		}
	}
	
	return $processed;
}


//Removes all non-whitelisted characters from the provided string.
function whitelistCharacters ($string, $mode = "string") {
	$regex = "/[^a-zA-Z0-9& ]/";
	if ($mode == "default") {
		//We're done.
	} else if ($mode == "string") {
		//We're also done.
	} else if ($mode == "numeric") {
		$regex = "/[^0-9]/";
		//We can get away with not including . because everything here should be integers.
	} else {
		//Unsupported mode.
		writeLog("Error: whitelistCharacters() received unsupported mode: ".$mode);
		return "";
	}
	
	$ret = preg_replace ($regex, "", $string);
	
	if (!$ret) {
		$ret = "";
	}
	
	return $ret;
}


?>