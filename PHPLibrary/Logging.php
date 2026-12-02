<?php
/*
	A library with some functions for writing to and managing log files.
*/

//Configuration:
//Stores the filename used for the log file.
const LOG_FILE_NAME = "log.txt";

//Stores the filename used for the one backup we keep of old log files.
const LOG_FILE_NAME_OLD = "log-old.txt";

date_default_timezone_set("America/Los_Angeles");



//Functions for people to use:
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Writes a message to a log file.
//Returns true on success or false on failure.
function writeLog ($message) {
	$filename = LOG_FILE_NAME;
	
	//Slap on a timestamp.
	$timestamp = date ("Y-m-d h:i:s a", time());
	
	$fp = fopen ($filename, "a");
	if ($fp === false) {
		//We couldn't open the file for some reason.
		return false;
	}
	
	$response = fwrite ($fp, $timestamp . "   " . $message . "\r\n");
	if ($response === false) {
		//It failed completely.
		return false;
	} else if ($response === 0) {
		//It wrote 0 bytes, which shouldn't be possible.
		return false;
	}
	
	fclose ($fp);
	
	//If we get here, it should have worked.
	return true;
}


//Clears the log file.
//Returns true on success (or on no job to be done), or false on failure.
function clearLog() {
	$filename = LOG_FILE_NAME;
	
	$resp = renameOldLogFile();
	if (!$resp) {
		//Something went wrong.
		writeLog("Error: unable to rename log file.");
		return false;
	}
	
	//Everything should be fine if we get here.
	return true;
}


//Functions for internal use:
//-------- -------- -------- -------- -------- -------- -------- -------- 

//Renames the log file so it can be kept around a little longer.
//Returns true on success or false on failure.
function renameOldLogFile () {
	//We'll use separate variables in case we ever want to make these configurable.
	$filename = LOG_FILE_NAME;
	$filenameOld = LOG_FILE_NAME_OLD;
	
	//There's no point in doing any of this if there isn't a current log file to rename.
	if (!file_exists ($filename)) {
		//We'll say this is job done.
		return true;
	}
	
	//First we clear out the old one, if there is one.
	if (file_exists ($filenameOld)) {
		if (!is_dir ($filenameOld)) {
			//There's already an old log file here. Delete it.
			$resp = unlink ($filenameOld);
			if (!$resp) {
				//Something went wrong and we couldn't delete it.
				return false;
			}
		} else {
			//There's a directory here with the name we're trying to use.
			//We'll play it safe and just leave it alone.
			return false;
		}
	} else {
		//No such file exists, so we're good to proceed.
	}
	
	//Now we rename the existing file, if there is one.
	$resp = rename ($filename, $filenameOld);
	if ($resp) {
		//We were successful.
		return true;
	} else {
		//Something went wrong.
		return false;
	}
}

?>